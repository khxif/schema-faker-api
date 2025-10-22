import type { Schema as PrismaASTSchema } from '@mrleebo/prisma-ast';
import { describe, expect, it } from 'vitest';
import { generateMongooseJsonSchema } from '../../../src/lib/schema-transformations/mongoose-json-schema.js';

describe('Mongoose Schema to JSON Schema', () => {
  it('should convert mongoose Schema to json Schema', () => {
    const jsonSchema = generateMongooseJsonSchema(schema);
    
    expect(jsonSchema).toHaveProperty('$schema', 'http://json-schema.org/draft-07/schema#');
    expect(jsonSchema.definitions).toHaveProperty('User');

    const userDef = jsonSchema.definitions.User;

    expect(userDef.type).toBe('object');
    expect(userDef.properties).toHaveProperty('name');
    expect(userDef.properties).toHaveProperty('email');
    expect(userDef.properties).toHaveProperty('createdAt');

    expect(userDef.properties.name.type).toBe('string');
    expect(userDef.properties.email.type).toBe('string');
    expect(userDef.properties.createdAt.type).toBe('string');

    expect(userDef.properties.name.faker).toBe('person.fullName');
    expect(userDef.properties.email.faker).toBe('internet.email');
    expect(userDef.properties.createdAt.faker).toBe('date.past');

    expect(userDef.required).toContain('name');
    expect(userDef.required).toContain('email');
  });
});

const schema = {
  User: {
    name: { type: 'String', required: true },
    email: { type: 'String', required: true, unique: true },
    createdAt: { type: 'Date', default: 'now' },
  },
};
