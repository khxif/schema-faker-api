import { describe, expect, it } from 'vitest';
import { normalizeKey } from '../../src/lib/utils.js';

describe('Utils', () => {
  it('should lowercase a string', () => {
    const output = normalizeKey('helloWorld');
    expect(output).toBe('helloworld');
  });

  it('should remove hyphens and underscores from a string', () => {
    const output = normalizeKey('hel_lo-world');
    expect(output).toBe('helloworld');
  });
});
