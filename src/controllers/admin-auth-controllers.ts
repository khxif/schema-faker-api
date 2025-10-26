import bcrypt from 'bcrypt';
import { and, eq } from 'drizzle-orm';
import type { Context } from 'hono';
import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { db } from '../db/index.js';
import { redis } from '../db/redis.js';
import { usersTable } from '../db/schema.js';

export const adminLogin = async (c: Context) => {
  const { email, password } = await c.req.json();
  if (!email || !password) return c.json({ message: 'Email and password are required' }, 400);

  const [user] = await db
    .select()
    .from(usersTable)
    .where(and(eq(usersTable.email, email), eq(usersTable.role, 'admin')))
    .limit(1);
  if (!user) return c.json({ message: 'Invalid email or password' }, 401);

  const isPasswordValid = await bcrypt.compare(password, user.password!);
  if (!isPasswordValid) return c.json({ message: 'Invalid email or password' }, 401);

  const jwtToken = jwt.sign({ id: user.id, email: user.email, role: user.role }, config.jwtSecret, {
    expiresIn: '7d',
  });

  await redis.del(`user:${user.id}:data`);

  return c.json({ user, token: jwtToken });
};

export const adminSignUp = async (c: Context) => {
  const { email, password } = await c.req.json();
  if (!email || !password) return c.json({ message: 'Email and password are required' }, 400);

  const hashedPassword = await bcrypt.hash(password, 10);

  await db.insert(usersTable).values({
    email,
    password: hashedPassword,
    name: 'Admin',
    role: 'admin',
  });

  return c.json({ message: 'Admin user created successfully' }, 201);
};
