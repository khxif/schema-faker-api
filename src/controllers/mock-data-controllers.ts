import { getSchema } from '@mrleebo/prisma-ast';
import { type Context } from 'hono';
import mongoose from 'mongoose';
import jsonSchema from 'mongoose-schema-jsonschema';
import { v4 as uuidv4 } from 'uuid';

import { generateStructuredMongooseMockData } from '../lib/generate-mockdata/mongoose.js';
import { generateStructuredPrismaMockData } from '../lib/generate-mockdata/prisma.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformations/mongoose-json-schema.js';
import { prismaToJsonSchema } from '../lib/schema-transformations/prisma-json-schema.js';
import { toScalarJsonSchema } from '../lib/schema-transformations/prisma-scalar-json-schema.js';
import { validateMongoUri } from '../lib/utils.js';
import { mongoUriSchema } from '../zod-schemas/zod-schema.js';

import PrismaClientPkg from '@prisma/client';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const { PrismaClient } = PrismaClientPkg;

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

export async function seedPrismaMockData(c: Context) {
  const tempId = uuidv4();
  const tempDir = path.join(process.cwd(), 'prisma/temp');
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

  const schemaPath = path.join(tempDir, `schema_${uuidv4()}.prisma`);

  try {
    const { schema, db, dbUri } = await c.req.json();
    if (!schema || !db || !dbUri) return c.json({ message: 'Missing Fields..' });

    if (dbUri) process.env.DATABASE_URL = dbUri;

    const prismaSchema = `datasource db {
  provider = "${db}"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

${schema}
`;

    fs.writeFileSync(schemaPath, prismaSchema);

    execSync(`npx prisma generate --schema=${schemaPath}`, { stdio: 'inherit' });
    execSync(`npx prisma migrate reset --force --skip-seed --schema=${schemaPath}`, {
      stdio: 'inherit',
    });

    const astSchema = getSchema(schema);
    const jsonSchema = prismaToJsonSchema(astSchema);
    const scalarJsonSchema = toScalarJsonSchema(jsonSchema);

    const mockData = await generateStructuredPrismaMockData(jsonSchema, scalarJsonSchema);

    const prisma = new PrismaClient();

    for (const modelName of Object.keys(mockData)) {
      const records = mockData[modelName];
      if (records.length > 0) {
        // @ts-ignore
        await prisma[modelName].deleteMany({});
        // @ts-ignore
        await prisma[modelName].createMany({
          data: records,
          skipDuplicates: true,
        });
      }
    }

    await prisma.$disconnect();
    fs.unlinkSync(schemaPath);

    return c.json({
      astSchema,
      jsonSchema,
      scalarJsonSchema,
      mockData,
    });
  } catch (error) {
    console.error(error);
    if (fs.existsSync(schemaPath)) fs.unlinkSync(schemaPath);
    return c.json({ message: 'Failed to generate mock data' }, 500);
  }
}
