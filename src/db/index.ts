import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.js';

export const db = drizzle(process.env.POSTGRES_DATABASE_URL!, { schema });
