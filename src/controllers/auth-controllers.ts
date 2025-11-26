import { config } from '../config/config.js';
import { db } from '../db/index.js';
import { redis } from '../db/redis.js';
import { usersTable } from '../db/schema.js';
import { supabase } from '../supabase/client.js';
import type { NewUser } from '../types/types.js';
import { eq } from 'drizzle-orm';
import { type Context } from 'hono';
import jwt from 'jsonwebtoken';

export async function googleLogin(c: Context) {
  const header = c.req.header('Authorization');
  if (!header) return c.json({ message: 'Authorization header missing' }, 401);

  const token = header.split(' ')[1];

  const { data, error } = await supabase.auth.getUser(token);
  if (error) return c.json({ message: 'Invalid token' }, 401);

  const userMetadata = data.user.user_metadata;

  const [existingUser] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, userMetadata.email as string))
    .limit(1);

  if (existingUser) {
    await db
      .update(usersTable)
      .set({ lastSignedIn: new Date() })
      .where(eq(usersTable.id, existingUser.id));

    const jwtToken = jwt.sign(
      { id: existingUser.id, email: existingUser.email, role: existingUser.role },
      config.jwtSecret,
      { expiresIn: '7d' },
    );

    await redis.del(`user:${existingUser.id}:data`);

    return c.json({ user: existingUser, token: jwtToken });
  }

  const newUser = {
    email: userMetadata.email,
    name: userMetadata.name,
    profilePicture: userMetadata.picture ?? '',
    lastSignedIn: new Date(),
    role: 'user',
    authProviderId: userMetadata.provider_id ?? '',
  } satisfies NewUser;

  const [user] = await db
    .insert(usersTable)
    .values(newUser)
    .returning({ id: usersTable.id, email: usersTable.email, role: usersTable.role });

  const jwtToken = jwt.sign({ id: user.id, email: user.email, role: user.role }, config.jwtSecret, {
    expiresIn: '7d',
  });

  return c.json({ user, token: jwtToken });
}

export async function getAuthMe(c: Context) {
  const userId = c.get('userId');
  if (!userId) return c.json({ message: 'UserID not found.' }, 404);

  const cachedUser = await redis.get(`user:${userId}:data`);
  if (cachedUser) return c.json({ data: cachedUser });

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) return c.json({ message: 'User not found' }, 404);

  await redis.set(`user:${user.id}:data`, JSON.stringify(user), { ex: 3600 });

  return c.json({ data: user });
}
