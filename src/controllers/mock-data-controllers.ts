import { getSchema } from '@mrleebo/prisma-ast';
import { type Context } from 'hono';
import mongoose from 'mongoose';
import jsonSchema from 'mongoose-schema-jsonschema';

import { generateStructuredMongooseMockData } from '../lib/generate-mockdata/mongoose.js';
import { generateStructuredPrismaMockData } from '../lib/generate-mockdata/prisma.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformations/mongoose-json-schema.js';
import { prismaToJsonSchema } from '../lib/schema-transformations/prisma-json-schema.js';
import { toScalarJsonSchema } from '../lib/schema-transformations/prisma-scalar-json-schema.js';
import { validateMongoUri } from '../lib/utils.js';
import { mongoUriSchema } from '../zod-schemas/zod-schema.js';

jsonSchema(mongoose);

export async function generateMongooseMockData(c: Context) {
  try {
    if (c.req.method === 'OPTIONS') return c.text('');

    const { schema } = await c.req.json();
    if (!schema) return c.json({ message: 'Missing Schema' });

    // const validateSchema = inputSchema.safeParse(schema);
    // if (!validateSchema.success) return c.json({ message: 'Invalid Schema' }, 400);

    const jsonSchema = generateMongooseJsonSchema(schema);
    const mockData = await generateStructuredMongooseMockData(jsonSchema);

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

    const mockData = await generateStructuredPrismaMockData(jsonSchema, scalarJsonSchema);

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
    const mockData = await generateStructuredMongooseMockData(jsonSchema);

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
