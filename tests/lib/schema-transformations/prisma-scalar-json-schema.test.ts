import { describe, expect, it } from 'vitest';
import { toScalarJsonSchema } from '../../../src/lib/schema-transformations/prisma-scalar-json-schema.js';

describe('Prisma Scalar JSON Schema Transformations', () => {
  it('should return a json schema', () => {
    const scalarJsonSchema = toScalarJsonSchema(jsonSchema);

    expect(typeof scalarJsonSchema).toBe('object');
    expect(scalarJsonSchema).toHaveProperty('$schema', 'http://json-schema.org/draft-07/schema#');
    expect(scalarJsonSchema).toHaveProperty('definitions');
    expect(typeof scalarJsonSchema.definitions).toBe('object');
  });

  it('should return a json schema with scalar fields only', () => {
    const scalarJsonSchema = toScalarJsonSchema(jsonSchema);
    expect(scalarJsonSchema.definitions.Post.properties).not.toHaveProperty('author');
  });
});

const jsonSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  definitions: {
    Post: {
      type: 'object',
      properties: {
        id: { type: 'number', 'x-autoIncrement': true },
        title: { type: 'string' },
        content: { type: 'string' },
        author: { type: 'object', properties: { name: { type: 'string' } } },
      },
    },
  },
};
