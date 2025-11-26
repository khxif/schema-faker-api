import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';

export const verifyUser = createMiddleware(async (c, next) => {
  try {
    const userId = c.get('userId');
    if (!userId) return c.json({ message: 'User not found' }, 404);

    const [user] = await db
      .select()
      .from(usersTable)
      .where(and(eq(usersTable.id, userId), eq(usersTable.role, 'user')))
      .limit(1);
    if (!user) return c.json({ message: 'User not found' }, 404);

    c.set('user', user);
    await next();
  } catch (error) {
    throw error;
  }
});
