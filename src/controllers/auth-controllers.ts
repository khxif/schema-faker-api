import { eq } from 'drizzle-orm';
import admin from 'firebase-admin';
import { type Context } from 'hono';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { config } from '../config/config.js';
import { db } from '../db/index.js';
import { usersTable } from '../db/schema.js';
import type { NewUser } from '../types/types.js';

admin.initializeApp({
  credential: admin.credential.cert(config.firebaseServiceAccount),
});

export async function googleLogin(c: Context) {
  try {
    const header = c.req.header('Authorization');
    if (!header) return c.json({ message: 'Authorization header missing' }, 401);

    const token = header.split(' ')[1];

    const decoded = await admin.auth().verifyIdToken(token);
    if (!decoded.email || !decoded.name || !decoded.user_id)
      return c.json({ message: 'Invalid Firebase token' }, 400);

    const [existingUser] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, decoded.email as string))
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
      email: decoded.email,
      name: decoded.name,
      profilePicture: decoded.picture ?? '',
      lastSignedIn: new Date(),
      role: 'user',
      authProviderId: decoded?.user_id,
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
    return c.json({ message: 'Failed to authenticate with Google' }, 500);
  }
}

export async function getAuthMe(c: Context) {
  try {
    const header = c.req.header('Authorization');
    if (!header) return c.json({ message: 'Authorization header missing' }, 401);

    const token = header.split(' ')[1];

    const decoded = jwt.verify(token, config.jwtSecret);
    if (!decoded || !(decoded as JwtPayload).id) return c.json({ message: 'Invalid JWT' }, 401);

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, (decoded as JwtPayload).id))
      .limit(1);
    if (!user) return c.json({ message: 'User not found' }, 404);

    return c.json({ user });
  } catch (error) {
    console.log(error);
    return c.json({ message: 'Invalid JWT' }, 500);
  }
}
