import crypto from 'crypto';
import argon2 from 'argon2';

export function generateApiKey(
  prefix?: string,
  format: 'hex' | 'base64' = 'hex',
  length: number = 32,
): string {
  const apiKey = crypto.randomBytes(length).toString(format);

  return prefix ? `${prefix}_${apiKey}` : apiKey;
}

export async function hashApiKey(apiKey: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const hashedKey = await argon2.hash(apiKey, { salt });
  
  return hashedKey;
}
