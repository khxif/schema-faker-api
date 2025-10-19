import { describe, expect, it } from 'vitest';
import { generateApiKey, hashApiKey, verifyApiKey } from '../../src/lib/api-key.js';

describe('API Key Utilities', () => {
  describe('generateApiKey', () => {
    it('creates a key with default options', () => {
      const apiKey = generateApiKey({});

      expect(typeof apiKey).toBe('string');
      expect(apiKey.length).toBeGreaterThan(0); 
    });

    it('creates a key with prefix', () => {
      const apiKey = generateApiKey({ prefix: 'test' });

      expect(apiKey.startsWith('test_')).toBe(true);
    });

    it('creates a hex key', () => {
      const apiKey = generateApiKey({ format: 'hex' });

      expect(apiKey.length).toBe(32 * 2);
    });

    it('creates a custom length hex key', () => {
      const apiKey = generateApiKey({ length: 50, format: 'hex' });
      
      expect(apiKey.length).toBe(50 * 2);
    });
  });

  describe('hashApiKey / verifyApiKey', () => {
    it('hashes and verifies the key correctly', async () => {
      const apiKey = generateApiKey({});
      const hashedKey = await hashApiKey(apiKey);

      expect(typeof hashedKey).toBe('string');
      expect(hashedKey).not.toBe(apiKey);

      expect(await verifyApiKey(hashedKey, apiKey)).toBe(true);
      expect(await verifyApiKey(hashedKey, 'wrong-key')).toBe(false);
    });
  });
});
