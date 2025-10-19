import { describe, expect, it } from 'vitest';
import { normalizeKey } from '../../src/lib/utils.js';

describe('Utils', () => {
  it('should remove underscores from a string', () => {
    const output = normalizeKey('hello_world');
    expect(output).toBe('helloworld');
  });

  it('should remove camelCase from a string', () => {
    const output = normalizeKey('helloWorld');
    expect(output).toBe('helloworld');
  });

  it('should remove hyphens from a string', () => {
    const output = normalizeKey('hello-world');
    expect(output).toBe('helloworld');
  });
});
