import { getSchema } from '@mrleebo/prisma-ast';
import type { Context } from 'hono';
import { type Schema, JSONSchemaFaker as jsf } from 'json-schema-faker';
import mongoose from 'mongoose';
import { createId } from '@paralleldrive/cuid2';
import { v4 as uuidv4 } from 'uuid';
import jsonSchema from 'mongoose-schema-jsonschema';

import { generateMockData } from '../lib/generate-mockdata.js';
import { prismaToJsonSchema } from '../lib/prisma-to-jsonschema.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformation.js';
import { toScalarJsonSchema } from '../lib/to-scalar-json-schema.js';
import { validateMongoUri } from '../lib/validate-mongo-uri.js';
import { mongoUriSchema } from '../zod-schema.js';

jsonSchema(mongoose);

export async function generateMongooseMockData(c: Context) {
  try {
    if (c.req.method === 'OPTIONS') return c.text('');

    const { schema } = await c.req.json();
    if (!schema) return c.json({ message: 'Missing Schema' });

    // const validateSchema = inputSchema.safeParse(schema);
    // if (!validateSchema.success) return c.json({ message: 'Invalid Schema' }, 400);

    const jsonSchema = generateMongooseJsonSchema(schema);
    const mockData = await generateMockData(jsonSchema);

    return c.json({ jsonSchema, mockData });
  } catch (error) {
    console.log(error);
    return c.json({ message: 'Failed to generate mock data' }, 500);
  }
}

export async function generatePrismaMockData(c: Context) {
  try {
    const { schema } = await c.req.json();
    if (!schema) return c.json({ message: 'Missing Schema' });

    const astSchema = getSchema(schema);
    const jsonSchema = prismaToJsonSchema(astSchema);
    const scalarJsonSchema = toScalarJsonSchema(jsonSchema);

    const mockData: Record<string, Record<string, any>[]> = {};

    const counters: Record<string, number> = {};
    const nextId = (model: string) => {
      if (!counters[model]) counters[model] = 1;
      else counters[model]++;
      return counters[model];
    };

    // Step 1: Generate scalar mock data
    for (const [modelName, modelDef] of Object.entries(scalarJsonSchema.definitions)) {
      const arraySchema: Schema = {
        type: 'array',
        minItems: 5,
        maxItems: 10,
        items: { $ref: `#/definitions/${modelName}` },
        definitions: scalarJsonSchema.definitions,
      };

      let records:Record<string,unknown>[] = await jsf.generate(arraySchema as Schema);

      // 🔹 Apply auto-increment if defined
      for (const [fieldName, fieldDef] of Object.entries(modelDef.properties)) {
        const field = fieldDef as JSONSchemaProperty;
        if (field['x-autoIncrement']) 
          records = records.map(r => ({ ...r, [fieldName]: nextId(modelName) }));

         if (field['x-uuid']) 
            records = records.map(r => ({ ...r, [fieldName]: uuidv4() }));
        
        if (field['x-cuid']) 
          records = records.map(r => ({ ...r, [fieldName]: createId() }));
        
      }

      mockData[modelName] = records;
    }

    // Step 2: Build relation mapping (find all relations in the schema)
    const relationMap: Record<
      string,
      Array<{
        fromModel: string;
        fromField: string;
        toModel: string;
        toField: string | null;
        fields: string[] | null;
        references: string[];
        relationType: '1:1' | '1:N';
      }>
    > = {};

    for (const [modelName, modelDef] of Object.entries(jsonSchema.definitions)) {
      for (const [fieldName, fieldDef] of Object.entries(modelDef.properties)) {
        const refModel = (fieldDef as any)['x-ref'];
        if (!refModel) continue;

        const relationType = (fieldDef as any)['x-relation'];
        const fields = (fieldDef as any)['x-fields'];
        const references = (fieldDef as any)['x-references'];

        if (!relationMap[modelName]) relationMap[modelName] = [];

        relationMap[modelName].push({
          fromModel: modelName,
          fromField: fieldName,
          toModel: refModel,
          toField: null, // Will find later
          fields: fields || null,
          references: references || ['id'],
          relationType: relationType || '1:1',
        });
      }
    }

    // Step 3: Forward linking - Set foreign keys for relations with fields
    for (const [modelName, relations] of Object.entries(relationMap)) {
      const records = mockData[modelName];
      if (!records) continue;

      for (const relation of relations) {
        if (!relation.fields) continue; // Skip inverse relations

        const targetRecords = mockData[relation.toModel];
        if (!targetRecords?.length) continue;

        const usedTargets = new Set<any>();

        records.forEach(record => {
          let randomTarget;

          if (relation.relationType === '1:1') {
            const availableTargets = targetRecords.filter(t => !usedTargets.has(t.id));
            randomTarget =
              availableTargets.length > 0
                ? availableTargets[Math.floor(Math.random() * availableTargets.length)]
                : targetRecords[Math.floor(Math.random() * targetRecords.length)];
            usedTargets.add(randomTarget.id);
          } else {
            randomTarget = targetRecords[Math.floor(Math.random() * targetRecords.length)];
          }

          // Set foreign key
          (relation.fields as string[]).forEach((fieldKey: string, idx: number) => {
            const refKey = relation.references[idx];
            record[fieldKey] = randomTarget[refKey];
          });

          // Set relation object
          record[relation.fromField] = shallowCopyWithoutRelations(randomTarget);
        });
      }
    }

    // Step 4: Reverse linking - Populate inverse relations
    for (const [modelName, relations] of Object.entries(relationMap)) {
      const records = mockData[modelName];
      if (!records) continue;

      for (const relation of relations) {
        if (!relation.fields) continue; // Only process relations with fields

        const targetRecords = mockData[relation.toModel];
        if (!targetRecords?.length) continue;

        // Find the inverse relation in target model
        const inverseRelations =
          relationMap[relation.toModel]?.filter(r => r.toModel === modelName && !r.fields) || [];

        for (const inverseRelation of inverseRelations) {
          records.forEach(record => {
            const foreignKeyValue = record[relation.fields![0]];
            const targetRecord = targetRecords.find(
              t => t[relation.references[0]] === foreignKeyValue,
            );

            if (targetRecord) {
              if (inverseRelation.relationType === '1:1') {
                targetRecord[inverseRelation.fromField] = shallowCopyWithoutRelations(record);
              } else if (inverseRelation.relationType === '1:N') {
                if (!targetRecord[inverseRelation.fromField]) {
                  targetRecord[inverseRelation.fromField] = [];
                }
                targetRecord[inverseRelation.fromField].push(shallowCopyWithoutRelations(record));
              }
            }
          });
        }
      }
    }

    return c.json({
      astSchema,
      jsonSchema,
      scalarJsonSchema,
      mockData,
    });
  } catch (error) {
    console.error(error);
    return c.json({ message: 'Failed to generate mock data' }, 500);
  }
}

function shallowCopyWithoutRelations(record: Record<string, unknown>) {
  if (!record || typeof record !== 'object') return record;

  const copy: Record<string, unknown> = {};

  for (const key in record) {
    const value = record[key];

    if (Array.isArray(value)) {
      if (value.length > 0 && typeof value[0] === 'object' && value[0] !== null) {
        continue; // Skip relation arrays
      }
      copy[key] = [...value];
    } else if (typeof value === 'object' && value !== null) {
      if ('id' in value) {
        continue; // Skip relation objects
      }
      copy[key] = { ...value };
    } else {
      copy[key] = value;
    }
  }

  return copy;
}

export async function seedMongooseMockData(c: Context) {
  try {
    const { schema, uri } = await c.req.json();
    if (!schema || !uri) return c.json({ message: 'Missing Schema or URI' });

    // const validateSchema = inputSchema.safeParse(schema);
    // if (!validateSchema.success) return c.json({ message: 'Invalid Schema' }, 400);

    const validateUri = mongoUriSchema.safeParse(uri);
    if (!validateUri.success) return c.json({ message: 'Invalid URI' }, 400);

    if (!(await validateMongoUri(uri))) return c.json({ message: 'Invalid MongoDB URI' }, 400);

    const jsonSchema = generateMongooseJsonSchema(schema);
    const mockData = await generateMockData(jsonSchema);

    for (const [model, fields] of Object.entries(schema)) {
      await mongoose.connect(uri).then(() => {
        console.log('Connected to MongoDB');
      });

      const mongooseSchema = new mongoose.Schema(fields as mongoose.SchemaDefinition);
      const newModel = mongoose?.models[model] || mongoose.model(model, mongooseSchema);

      await newModel.deleteMany({});
      await newModel.insertMany(mockData[model]);
      await mongoose.connection.close();
    }

    return c.json({ jsonSchema, mockData });
  } catch (error) {
    console.log(error);
    return c.json({ message: 'Failed to generate mock data' }, 500);
  }
}
