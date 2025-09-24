import type { Context, Next } from 'hono';
import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export async function verifyUser(c: Context, next: Next) {
  try {
    const userId = c.get('userId');
    if (!userId) return c.json({ message: 'User not found' }, 404);

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) return c.json({ message: 'User not found' }, 404);

    c.set('user', user);
    await next();
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Invalid User' }, 500);
  }
}
