import z from 'zod';

export const mongoUriSchema = z
  .url()
  .regex(/^mongodb(\+srv)?:\/\//, 'Must be a valid MongoDB connection string');
