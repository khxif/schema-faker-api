import { integer, pgEnum, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role_enum', ['user', 'admin']);
export const schemaTypeEnum = pgEnum('schema_type', ['json', 'mongoose', 'prisma', 'drizzle']);

export const usersTable = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  profilePicture: varchar({ length: 255 }),
  lastSignedIn: timestamp().defaultNow().notNull(),
  role: roleEnum('role').default('user'),
  authProviderId: varchar({ length: 255 }).notNull().unique(),
  endpointsLeft: integer().default(5).notNull(),
});

export const mockApiTable = pgTable('mock_api', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer()
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  path: varchar({ length: 100 }).notNull(),
  schema: varchar({ length: 5000 }).notNull(),
  schemaType: schemaTypeEnum('schema_type').notNull(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});

export const apiKeyTable = pgTable('api_keys', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer()
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  name: varchar({ length: 255 }).notNull(),
  key: varchar({ length: 255 }).notNull().unique(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
