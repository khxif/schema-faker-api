import { eq } from 'drizzle-orm';
import { type Context } from 'hono';
import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';
import { supabase } from '../supabase/client.js';
import type { NewUser } from '../types/types.js';

export async function googleLogin(c: Context) {
  try {
    const header = c.req.header('Authorization');
    if (!header) return c.json({ message: 'Authorization header missing' }, 401);

    const token = header.split(' ')[1];

    const { data, error } = await supabase.auth.getUser(token);
    console.log(data);
    console.log(error);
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

    const jwtToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: '7d' },
    );

    return c.json({ user, token: jwtToken });
  } catch (error) {
    return c.json(
      { message: (error as Error).message || 'Failed to authenticate with Google' },
      500,
    );
  }
}

export async function getAuthMe(c: Context) {
  try {
    const userId = c.get('userId');
    if (!userId) return c.json({ message: 'UserID not found.' }, 404);

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) return c.json({ message: 'User not found' }, 404);

    return c.json({ data: user });
  } catch (error) {
    console.log(error);
    return c.json({ message: (error as Error).message || 'Failed to retrieve user' }, 500);
  }
}
