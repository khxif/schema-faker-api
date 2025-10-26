import { and, eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { db } from '../db/index.js';
import { redis } from '../db/redis.js';
import { apiKeyTable, usersTable } from '../db/schema.js';
import { generateApiKey, hashApiKey } from '../lib/api-key.js';

export const getApiKeys = async (c: Context) => {
  const user = c.get('user');
  if (!user) return c.json({ message: 'User not found' }, 404);

  const cachedApiKeys = await redis.get(`user:${user.id}:apiKeys`);
  if (cachedApiKeys) return c.json({ data: cachedApiKeys });

  const apiKeys = await db.select().from(apiKeyTable).where(eq(apiKeyTable.userId, user.id));
  await redis.set(`user:${user.id}:apiKeys`, JSON.stringify(apiKeys), { ex: 3600 });

  return c.json({ data: apiKeys });
};

export const createApiKey = async (c: Context) => {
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
  });

  await redis.del(`user:${user.id}:apiKeys`);

  return c.json({ data: apiKey, message: 'API Key created successfully' }, 201);
};

export const deleteApiKey = async (c: Context) => {
  const user = c.get('user');
  if (!user) return c.json({ message: 'User not found' }, 404);

  const { id } = c.req.param();
  if (!id) return c.json({ message: 'API Key ID is required' }, 400);

  await db.delete(apiKeyTable).where(and(eq(apiKeyTable.id, id), eq(apiKeyTable.userId, user.id)));
  await db
    .update(usersTable)
    .set({ endpointsLeft: user.endpointsLeft + 1 })
    .where(eq(usersTable.id, user.id));
    
  await redis.del(`user:${user.id}:apiKeys`);

  return c.json({ message: 'API Key deleted successfully' });
};
