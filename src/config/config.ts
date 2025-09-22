import 'dotenv/config';

interface Config {
  port: number;
  firebaseServiceAccount: string;
  dbUrl: string;
  jwtSecret: string;
}

if (!process.env.FIREBASE_SERVICE_ACCOUNT || !process.env.DATABASE_URL || !process.env.JWT_SECRET)
  throw new Error('Missing Environment Variables.');

export const config: Config = {
  port: Number(process.env.PORT ?? 8888),
  firebaseServiceAccount: JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT),
  dbUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
};
