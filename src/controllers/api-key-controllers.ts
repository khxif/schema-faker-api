import type { Context } from 'hono';
import { db } from '../db/index.js';
import { apiKeyTable } from '../db/schema.js';
import { generateApiKey, hashApiKey } from '../lib/api-key.js';
import { and, eq } from 'drizzle-orm';

export const getApiKeys = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const apiKeys = await db.select().from(apiKeyTable).where(eq(apiKeyTable.userId, user.id));

    return c.json({ data: apiKeys });
  } catch (error) {
    return c.json({ message: (error as Error).message || 'Failed to fetch API Keys' }, 500);
  }
};

export const createApiKey = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const { name } = await c.req.json();
    if (!name) return c.json({ message: 'Name is required' }, 400);

    const [existingKey] = await db
      .select()
      .from(apiKeyTable)
      .where(and(eq(apiKeyTable.userId, user.id), eq(apiKeyTable.name, name)))
      .limit(1);
    if (existingKey) return c.json({ message: 'API Key with this name already exists' }, 400);

    const apiKey = generateApiKey({ prefix: 'sc' });
    const hashedApiKey = await hashApiKey(apiKey);

    await db.insert(apiKeyTable).values({
      userId: user.id,
      name,
      key: hashedApiKey,
      createdAt: new Date(),
    });

    return c.json({ data: apiKey, message: 'API Key created successfully' }, 201);
  } catch (error) {
    return c.json({ message: (error as Error).message || 'Failed to create API Key' }, 500);
  }
};

export const deleteApiKey = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) return c.json({ message: 'User not found' }, 404);

    const { id } = c.req.param();
    if (!id) return c.json({ message: 'API Key ID is required' }, 400);
    if (isNaN(Number(id))) return c.json({ message: 'API Key ID must be a number' }, 400);

    await db
      .delete(apiKeyTable)
      .where(and(eq(apiKeyTable.id, Number(id)), eq(apiKeyTable.userId, user.id)));

    return c.json({ message: 'API Key deleted successfully' });
  } catch (error) {
    return c.json({ message: (error as Error).message || 'Failed to delete API Key' }, 500);
  }
};
