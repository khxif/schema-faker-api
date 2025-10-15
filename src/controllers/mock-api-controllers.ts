import { getSchema } from '@mrleebo/prisma-ast';
import { and, eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { JSONSchemaFaker as jsf, type Schema } from 'json-schema-faker';
import { db } from '../db/index.js';
import { apiKeyTable, mockApiTable, usersTable } from '../db/schema.js';
import { verifyApiKey } from '../lib/api-key.js';
import { generateStructuredMongooseMockData } from '../lib/generate-mockdata/mongoose.js';
import { generateStructuredPrismaMockData } from '../lib/generate-mockdata/prisma.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformations/mongoose-json-schema.js';
import { prismaToJsonSchema } from '../lib/schema-transformations/prisma-json-schema.js';
import { toScalarJsonSchema } from '../lib/schema-transformations/prisma-scalar-json-schema.js';
import { smartFields } from '../lib/smart-fields.js';
import { normalizeKey } from '../lib/utils.js';

export const getMockAPIs = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const APIs = await db.select().from(mockApiTable).where(eq(mockApiTable.userId, user.id));

    return c.json({ data: APIs }, 200);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to fetch mock APIs' }, 500);
  }
};

export async function createMockAPI(c: Context) {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const { path, schema, schemaType } = await c.req.json();
    if (!path || !schema || !schemaType) return c.json({ message: 'Missing Entries.' }, 400);

    const [existingEndpoint] = await db
      .select()
      .from(mockApiTable)
      .where(and(eq(mockApiTable.path, path), eq(mockApiTable.userId, user.id)))
      .limit(1);
    if (existingEndpoint) return c.json({ message: 'Path already exists' }, 400);

    await db.insert(mockApiTable).values({
      userId: user.id,
      path,
      schema,
      schemaType,
    });

    await db
      .update(usersTable)
      .set({ endpointsLeft: user.endpointsLeft - 1 })
      .where(eq(usersTable.id, user.id));

    return c.json({ message: 'Mock API created successfully' }, 201);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to create mock API' }, 500);
  }
}

export async function deleteMockAPI(c: Context) {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const apiId = c.req.param('id');
    if (!apiId) return c.json({ message: 'Missing API Id.' }, 400);

    const [existingEndpoint] = await db
      .select()
      .from(mockApiTable)
      .where(eq(mockApiTable.id, apiId))
      .limit(1);
    if (!existingEndpoint) return c.json({ message: 'Mock API not found' }, 404);

    if (existingEndpoint.userId !== user.id)
      return c.json({ message: 'You do not have permission to delete this mock API' }, 403);

    await db.delete(mockApiTable).where(eq(mockApiTable.id, apiId));

    await db
      .update(usersTable)
      .set({ endpointsLeft: user.endpointsLeft + 1 })
      .where(eq(usersTable.id, user.id));

    return c.json({ message: 'Mock API deleted successfully' }, 200);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to delete mock API' }, 500);
  }
}

export async function getAPIEndpoint(c: Context) {
  try {
    const userId = c.req.param('userId');
    const path = c.req.param('path');
    if (!userId || !path) return c.json({ message: 'Missing Entries.' }, 400);

    const [isExistingUser] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    if (!isExistingUser) return c.json({ message: 'User not found' }, 404);

    const [existingEndpoint] = await db
      .select()
      .from(mockApiTable)
      .where(and(eq(mockApiTable.userId, userId), eq(mockApiTable.path, `/${path}`)))
      .limit(1);
    if (!existingEndpoint) return c.json({ message: 'API Endpoint not found' }, 404);

    const apiKey = c.req.header('x-api-key');
    if (!apiKey) return c.json({ message: 'API Key is required' }, 401);

    const apiKeys = await db.select().from(apiKeyTable).where(eq(apiKeyTable.userId, userId));
    if (apiKeys.length === 0) return c.json({ message: 'No API Keys found for this user' }, 403);

    let validApiKeyHash = null;

    const isValidKey = await Promise.all(
      apiKeys.map(async key => {
        const isValidApiKey = await verifyApiKey(key.key, apiKey);
        if (isValidApiKey) validApiKeyHash = key.key;

        return isValidApiKey;
      }),
    );
    if (!validApiKeyHash) return c.json({ message: 'Invalid API Key' }, 403);

    const schema = existingEndpoint.schema;

    let mockData: Record<string, unknown> = {};

    if (existingEndpoint.schemaType === 'json') {
      for (const [key, def] of Object.entries(JSON.parse(schema))) {
        if (smartFields[normalizeKey(key)])
          (def as JSONSchemaProperty).faker = smartFields[normalizeKey(key)];

        const arraySchema: Schema = {
          type: 'array',
          minItems: 5,
          maxItems: 10,
          items: {
            type: 'object',
            properties: JSON.parse(schema),
            additionalProperties: false,
          },
        };

        mockData = await jsf.generate(arraySchema);
      }
    }

    if (existingEndpoint.schemaType === 'mongoose') {
      const jsonSchema = generateMongooseJsonSchema(JSON.parse(schema));
      mockData = await generateStructuredMongooseMockData(jsonSchema);
    }

    if (existingEndpoint.schemaType === 'prisma') {
      const astSchema = getSchema(schema);
      const jsonSchema = prismaToJsonSchema(astSchema);
      const scalarJsonSchema = toScalarJsonSchema(jsonSchema);

      mockData = await generateStructuredPrismaMockData(jsonSchema, scalarJsonSchema);
    }

    await db
      .update(apiKeyTable)
      .set({ updatedAt: new Date() })
      .where(eq(apiKeyTable.key, validApiKeyHash!));

    return c.json(mockData);
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to fetch API endpoint' }, 500);
  }
}
