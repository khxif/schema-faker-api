// @ts-nocheck

import type { Schema as PrismaASTSchema } from '@mrleebo/prisma-ast';
import { smartFields } from './smart-fields.js';
import { normalizeKey } from './utils.js';
import { stringSimilarity } from 'string-similarity-js';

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

      const attrs =
        property.attributes?.map(attr => ({
          name: attr.name,
          args: attr.args?.map(arg => arg.value),
        })) || [];

      newProperty['x-prisma-attributes'] = attrs;

      if (attrs.some(a => a.name === 'id')) {
        newProperty['x-prisma-id'] = true;
      }
      if (attrs.some(a => a.name === 'unique')) {
        newProperty['x-prisma-unique'] = true;
      }
      const defaultAttr = attrs.find(a => a.name === 'default');
      if (defaultAttr) {
        newProperty['x-prisma-default'] = defaultAttr.args?.[0];
      }

      const relationAttr = property.attributes?.find(a => a.name === 'relation');
      if (relationAttr) {
        const fieldsArg = relationAttr.args?.find(arg => arg.value?.key === 'fields');
        const referencesArg = relationAttr.args?.find(arg => arg.value?.key === 'references');

        const fields = fieldsArg?.value?.value?.args?.map(a => a) || [];
        const references = referencesArg?.value?.value?.args?.map(a => a) || [];

        newProperty['x-prisma-relation'] = {
          model: fieldType, // relation model name
          fields,
          references,
        };
      }

      jsonSchema.definitions[model.name].properties[property.name] = newProperty;
    });
  });

  return jsonSchema;
}
