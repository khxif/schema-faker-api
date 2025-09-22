import type { InferInsertModel } from 'drizzle-orm';
import type { usersTable } from '../db/schema.ts';

export type NewUser = InferInsertModel<typeof usersTable>;
