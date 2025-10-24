import { integer, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role_enum', ['user', 'admin']);
export const schemaTypeEnum = pgEnum('schema_type', ['json', 'mongoose', 'prisma', 'drizzle']);

export const usersTable = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  password: varchar({ length: 255 }),
  profilePicture: varchar({ length: 255 }),
  lastSignedIn: timestamp().defaultNow(),
  role: roleEnum('role').default('user'),
  authProviderId: varchar({ length: 255 }).unique(),
  endpointsLeft: integer().default(5).notNull(),
});

export const mockApiTable = pgTable('mock_api', {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid()
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  path: varchar({ length: 100 }).notNull(),
  schema: varchar({ length: 5000 }).notNull(),
  schemaType: schemaTypeEnum('schema_type').notNull(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});

export const apiKeyTable = pgTable('api_keys', {
  id: uuid().primaryKey().defaultRandom(),
  userId: uuid()
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  name: varchar({ length: 255 }).notNull(),
  key: varchar({ length: 255 }).notNull().unique(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
