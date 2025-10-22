import type { Schema as PrismaASTSchema } from '@mrleebo/prisma-ast';
import { describe, expect, it } from 'vitest';
import { prismaToJsonSchema } from '../../../src/lib/schema-transformations/prisma-json-schema.js';

describe('Prisma AST to json Schema Transformations', () => {
  it('should return a json schema ', () => {
    const jsonSchema = prismaToJsonSchema(astSchema);

    expect(typeof jsonSchema).toBe('object');
    expect(jsonSchema).toHaveProperty('$schema', 'http://json-schema.org/draft-07/schema#');

    expect(jsonSchema).toHaveProperty('definitions');
    expect(typeof jsonSchema.definitions).toBe('object');

    expect(jsonSchema.definitions).toHaveProperty('Post');
    expect(jsonSchema.definitions.Post).toHaveProperty('type', 'object');
    expect(jsonSchema.definitions.Post).toHaveProperty('properties');

    const postProps = jsonSchema.definitions.Post.properties;
    expect(postProps.id).toEqual({ type: 'number', 'x-autoIncrement': true, faker: 'string.uuid' });
    expect(postProps.title.type).toBe('string');
    expect(postProps.content.type).toBe('string');

    expect(postProps).toHaveProperty('content');
  });

  it('should ignore non-model AST entries', () => {
    const jsonSchema = prismaToJsonSchema(astSchema);
    expect(jsonSchema.definitions).not.toHaveProperty('break');
  });
});

const astSchema = {
  type: 'schema',
  list: [
    {
      type: 'model',
      name: 'Post',
      properties: [
        {
          type: 'field',
          name: 'id',
          fieldType: 'Int',
          array: false,
          optional: false,
          attributes: [
            {
              type: 'attribute',
              name: 'id',
              kind: 'field',
            },
            {
              type: 'attribute',
              name: 'default',
              kind: 'field',
              args: [
                {
                  type: 'attributeArgument',
                  value: {
                    type: 'function',
                    name: 'autoincrement',
                  },
                },
              ],
            },
          ],
        },
        {
          type: 'field',
          name: 'title',
          fieldType: 'String',
          array: false,
          optional: false,
          attributes: [
            {
              type: 'attribute',
              name: 'VarChar',
              kind: 'field',
              group: 'db',
              args: [
                {
                  type: 'attributeArgument',
                  value: '255',
                },
              ],
            },
          ],
        },
        {
          type: 'field',
          name: 'content',
          fieldType: 'String',
          array: false,
          optional: true,
        },
      ],
    },
    {
      type: 'break',
    },
  ],
} as PrismaASTSchema;
