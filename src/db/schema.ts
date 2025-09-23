import { integer, pgEnum, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role_enum', ['user', 'admin']);

export const usersTable = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  profilePicture: varchar({ length: 255 }).notNull(),
  lastSignedIn: timestamp().notNull(),
  role: roleEnum('role').default('user'),
  authProviderId: varchar({ length: 255 }).notNull().unique(),
  endpointsLeft: integer().default(5).notNull(),
});
