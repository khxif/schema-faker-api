import { getSchema } from '@mrleebo/prisma-ast';
import type { Context } from 'hono';
import { type Schema, JSONSchemaFaker as jsf } from 'json-schema-faker';
import mongoose from 'mongoose';
import jsonSchema from 'mongoose-schema-jsonschema';
import { generateMockData } from '../lib/generate-mockdata.js';
import { prismaToJsonSchema } from '../lib/prisma-to-jsonschema.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformation.js';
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

    const mockData: Record<string, Record<string, any>[]> = {};

    for (const [modelName, modelDef] of Object.entries(jsonSchema.definitions)) {
      const arraySchema: Schema = {
        type: 'array',
        minItems: 5,
        maxItems: 10,
        items: { $ref: `#/definitions/${modelName}` },
        definitions: jsonSchema.definitions,
      };
      const data = await jsf.generate(arraySchema as Schema);
      mockData[modelName] = data;
      let autoincrementCounter = 1;

      const processedData = data?.map((record: Record<string, any>) => {
        const processedRecord = { ...record };

        for (const [fieldName, fieldDef] of Object.entries(modelDef.properties)) {
          const def = fieldDef as Record<string, any>;

          const hasAutoIncrement = def['x-prisma-default']?.name === 'autoincrement';
          const isIdField = def['x-prisma-id'] === true;

          if (hasAutoIncrement && isIdField) processedRecord[fieldName] = autoincrementCounter++;
        }

        return processedRecord;
      });
      mockData[modelName] = processedData;
    }

    return c.json({
      astSchema,
      jsonSchema,
      mockData: cleanGeneratedData(mockData),
    });
  } catch (error) {
    console.log(error);
    return c.json({ message: 'Failed to generate mock data' }, 500);
  }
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

function cleanGeneratedData(
  data: Record<string, Record<string, any>>[] | Record<string, Record<string, any>>,
): any {
  if (Array.isArray(data)) return data.map(cleanGeneratedData);

  if (data && typeof data === 'object') {
    const cleaned: Record<string, Record<string, any>> = {};

    for (const [key, value] of Object.entries(data)) {
      // Skip all x-prisma-* properties and relation metadata
      if (!key.startsWith('x-prisma-') && key !== 'x-relation')
        cleaned[key] = cleanGeneratedData(value);
    }

    return cleaned;
  }

  return data;
}
