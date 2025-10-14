import argon2 from 'argon2';
import crypto from 'crypto';

interface GenerateApiKeyOptions {
  prefix?: string;
  format?: 'hex' | 'base64';
  length?: number;
}

export function generateApiKey({
  format = 'base64',
  prefix,
  length = 32,
}: GenerateApiKeyOptions): string {
  const apiKey = crypto.randomBytes(length).toString(format);

  return prefix ? `${prefix}_${apiKey}` : apiKey;
}

export async function hashApiKey(apiKey: string): Promise<string> {
  return argon2.hash(apiKey);
}

export const verifyApiKey = async (hashedKey: string, apiKey: string): Promise<boolean> => {
  return argon2.verify(hashedKey, apiKey);
};
