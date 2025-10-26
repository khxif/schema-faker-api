import 'dotenv/config';

interface Config {
  port: number;
  dbUrl: string;
  jwtSecret: string;
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  upstashRedisRestUrl: string;
  upstashRedisRestToken: string;
}

if (
  !process.env.POSTGRES_DATABASE_URL ||
  !process.env.JWT_SECRET ||
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
  !process.env.UPSTASH_REDIS_REST_URL ||
  !process.env.UPSTASH_REDIS_REST_TOKEN
)
  throw new Error('Missing Environment Variables.');

export const config: Config = {
  port: Number(process.env.PORT ?? 8888),
  dbUrl: process.env.POSTGRES_DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  upstashRedisRestUrl: process.env.UPSTASH_REDIS_REST_URL,
  upstashRedisRestToken: process.env.UPSTASH_REDIS_REST_TOKEN,
};
