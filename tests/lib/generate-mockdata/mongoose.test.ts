import { describe, expect, it } from 'vitest';
import { toScalarJsonSchema } from '../../../src/lib/schema-transformations/prisma-scalar-json-schema.js';
import { generateStructuredMongooseMockData } from '../../../src/lib/generate-mockdata/mongoose.js';
import mongoose from 'mongoose';

describe('Generate mock data for mongoose Schema', () => {
  it('should generate mock data for all fields', async () => {
    const mockData = await generateStructuredMongooseMockData(jsonSchema);

    expect(mockData.User.length).toBeGreaterThan(0);
    const user = mockData.User[0];

    expect(user).toHaveProperty('_id');
    expect(user._id).toBeInstanceOf(mongoose.Types.ObjectId);

    expect(user).toHaveProperty('name');
    expect(user).toHaveProperty('email');
    expect(user).toHaveProperty('createdAt');

    expect(typeof user.name).toBe('string');
    expect(typeof user.email).toBe('string');
    expect(typeof user.createdAt).toBe('string');
  });
});

const jsonSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  definitions: {
    User: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          faker: 'person.fullName',
        },
        email: {
          type: 'string',
          faker: 'internet.email',
        },
        createdAt: {
          type: 'string',
          format: 'date-time',
          faker: 'date.past',
        },
      },
      required: ['name', 'email'],
    },
  },
};
