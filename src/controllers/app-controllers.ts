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

    const mockData: Record<string, Record<string, unknown>[]> = {};
    const idCounters: Record<string, number> = {};

    // Step 1: Generate base mock data for all models
    for (const key of Object.keys(jsonSchema.definitions)) {
      const arraySchema: Schema = {
        type: 'array',
        minItems: 5,
        maxItems: 10,
        items: { $ref: `#/definitions/${key}` },
        definitions: jsonSchema.definitions,
      };
      const data = await jsf.generate(arraySchema as Schema);
      mockData[key] = data;
      idCounters[key] = 1;
    }

    // Step 2: Assign IDs and deterministic relations
    for (const [modelName, records] of Object.entries(mockData)) {
      const modelSchema = jsonSchema.definitions[modelName];
      const modelFields = Object.entries(modelSchema.properties || {});

      for (let i = 0; i < records.length; i++) {
        const record = records[i];

        for (const [fieldName, fieldSchema] of modelFields) {
          const field: any = fieldSchema;

          // Auto-increment IDs
          if (field['x-prisma-id'] && field['x-prisma-default']?.name === 'autoincrement') {
            record[fieldName] = i + 1;
          }

          // Relations
          if (field['x-prisma-relation']) {
            const relation = field['x-prisma-relation'] as {
              model: string;
              fields: string[];
              references: string[];
            };

            const relatedRecords = mockData[relation.model];
            if (!relatedRecords || !relatedRecords.length) continue;

            // Assign deterministically (wrap around if needed)
            const relatedRecord = relatedRecords[i % relatedRecords.length];
            for (let j = 0; j < relation.fields.length; j++) {
              record[relation.fields[j]] = relatedRecord[relation.references[j]];
            }
          }
        }
      }
    }

    // Step 3: Populate reverse relations (e.g., User.posts)
    if (mockData.User && mockData.Post) {
      for (const user of mockData.User) {
        user.posts = mockData.Post.filter(p => p.authorId === user.id);
      }
    }

    return c.json({
      astSchema,
      jsonSchema,
      mockData,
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
