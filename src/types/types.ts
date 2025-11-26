import type { usersTable } from '../db/schema.ts';
import type { InferInsertModel } from 'drizzle-orm';
import type { JwtPayload } from 'jsonwebtoken';

export interface AuthJWTPayload extends JwtPayload {
  id: string;
  email: string;
  role: string;
}

export type NewUser = InferInsertModel<typeof usersTable>;
