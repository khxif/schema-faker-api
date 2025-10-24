import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';

export const getDashboardOverview = async (c: Context) => {
  const users = await db.select().from(usersTable).where(eq(usersTable.role, 'user'));

  return c.json({ totalUsers: users.length, users });
};
