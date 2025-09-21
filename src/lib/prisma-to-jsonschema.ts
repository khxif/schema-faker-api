import type { Schema as PrismaASTSchema } from '@mrleebo/prisma-ast';
import { stringSimilarity } from 'string-similarity-js';
import { smartFields } from './smart-fields.js';
import { normalizeKey } from './utils.js';

export function prismaToJsonSchema(schema: PrismaASTSchema) {
  const jsonSchema: JSONSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions: {},
  };

  schema.list.forEach(model => {
    if (model.type !== 'model') return;

    jsonSchema.definitions[model.name] = {
      type: 'object',
      properties: {},
    };

    model?.properties?.forEach(property => {
      if (property.type !== 'field') return;

      const fieldType = property.fieldType;
      let newProperty: JSONSchemaProperty;

      if (typeMapping[fieldType as string]) {
        newProperty = { type: typeMapping[fieldType as string] };

        if (fieldType === 'DateTime') newProperty.format = 'date-time';
      } else {
        if (property.array)
          newProperty = { type: 'array', items: { $ref: `#/definitions/${fieldType}` } };
        else newProperty = { $ref: `#/definitions/${fieldType}` };
      }

      let bestKey: string | null = null;
      let bestScore: number = 0;

      for (const smartKey of Object.keys(smartFields)) {
        const score = stringSimilarity(normalizeKey(property.name), smartKey);
        if (score > bestScore) {
          bestScore = score;
          bestKey = smartKey;
        }
      }

      if (bestKey && bestScore > 0.6) newProperty.faker = smartFields[bestKey];


      jsonSchema.definitions[model.name].properties[property.name] = newProperty;
    });
  });

  return jsonSchema;
}

const typeMapping: Record<string, 'string' | 'number' | 'boolean' | 'object'> = {
  String: 'string',
  Number: 'number',
  Int: 'number',
  Boolean: 'boolean',
  DateTime: 'string',
  Object: 'object',
  Mixed: 'object',
  ObjectId: 'string',
};
