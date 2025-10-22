import { describe, expect, it } from 'vitest';
import { generateStructuredPrismaMockData } from '../../../src/lib/generate-mockdata/prisma.js';

describe('Generate mock data for prisma Schema', () => {
  it('should generate mock data for all fields', async () => {
    const mockData = await generateStructuredPrismaMockData(jsonSchema, scalarJsonSchema);

    expect(mockData).toHaveProperty('User');
    expect(Array.isArray(mockData.User)).toBe(true);
    expect(mockData.User.length).toBeGreaterThan(0);

    const firstUser = mockData.User[0];

    expect(firstUser).toHaveProperty('id');
    expect(firstUser).toHaveProperty('email');
    expect(firstUser).toHaveProperty('name');

    expect(typeof firstUser.id).toBe('number');
    expect(typeof firstUser.email).toBe('string');
    expect(typeof firstUser.name).toBe('string');

    expect(mockData.User[1].id).toBeGreaterThan(mockData.User[0].id);
  });
});

const jsonSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  definitions: {
    User: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          'x-autoIncrement': true,
          faker: 'string.uuid',
        },
        email: {
          type: 'string',
          faker: 'internet.email',
        },
        name: {
          type: 'string',
          faker: 'person.fullName',
        },
      },
    },
  },
};

const scalarJsonSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  definitions: {
    User: {
      type: 'object',
      properties: {
        id: {
          type: 'number',
          'x-autoIncrement': true,
          faker: 'string.uuid',
        },
        email: {
          type: 'string',
          faker: 'internet.email',
        },
        name: {
          type: 'string',
          faker: 'person.fullName',
        },
      },
      required: ['id', 'email', 'name'],
    },
  },
};
