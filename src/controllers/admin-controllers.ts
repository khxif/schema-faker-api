import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';
import { redis } from '../db/redis.js';

export const getDashboardOverview = async (c: Context) => {
  const cached = await redis.get('overview');
  if (cached) return c.json(cached);

  const users = await db.select().from(usersTable).where(eq(usersTable.role, 'user'));

  await redis.set('overview', JSON.stringify({ totalUsers: users.length, users }));
  await redis.expire('overview', 300); 

  return c.json({ totalUsers: users.length, users });
};
