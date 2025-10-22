import mongoose from 'mongoose';
import jsonSchema from 'mongoose-schema-jsonschema';
import { stringSimilarity } from 'string-similarity-js';
import { smartFields } from '../smart-fields.js';
import { normalizeKey } from '../utils.js';

jsonSchema(mongoose);

export const generateMongooseJsonSchema = (schema: Record<string, unknown>) => {
  const jsonSchema: JSONSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions: {},
  };

  for (const [model, fields] of Object.entries(schema)) {
    const mongooseSchema = new mongoose.Schema(fields as mongoose.SchemaDefinition);

    const modelJsonSchema = mongooseSchema.jsonSchema();
    if (!modelJsonSchema?.properties) return jsonSchema;

    for (const [key, def] of Object.entries(modelJsonSchema.properties)) {
      const definition = def as ExtendedJSONSchema;

      // if (
      //   (definition.type === 'number' || definition.type === 'integer') &&
      //   definition.minimum === undefined
      // ) {
      //   definition.minimum = 0;
      //   definition.type = 'integer';
      // }
      if (
        definition.type === 'string' &&
        definition.format === 'date-time' &&
        definition.default == 'now'
      ) {
        definition.default = undefined;
        definition.faker = 'date.recent';
      }

      if (
        definition &&
        typeof definition === 'object' &&
        'type' in definition &&
        definition.type === 'Date'
      ) {
        definition.type = 'string';
        definition.format = 'date-time';
      }

      if (definition['x-ref']) {
        modelJsonSchema.properties[key] = {
          type: 'string',
          pattern: definition.pattern,
          'x-ref': definition['x-ref'],
        } as ExtendedJSONSchema;

        continue;
      }

      if (definition.type === 'array') {
        const items = definition.items;
        if (items && typeof items === 'object' && 'x-ref' in items) {
          (modelJsonSchema.properties[key] as ExtendedJSONSchema).items = {
            type: 'string',
            'x-ref': items['x-ref'],
            pattern: items.pattern,
          };
          continue;
        }
      }

      if (smartFields[normalizeKey(key)]) {
        modelJsonSchema.properties[key] = {
          ...(definition as object),
          faker: smartFields[normalizeKey(key)],
        } as JSONSchemaProperty;
      } else {
        let bestKey: string | null = null;
        let bestScore: number = 0;

        for (const smartKey of Object.keys(smartFields)) {
          const score = stringSimilarity(key, smartKey);
          if (score > bestScore) {
            bestScore = score;
            bestKey = smartKey;
          }
        }

        if (bestKey && bestScore > 0.6)
          modelJsonSchema.properties[key] = {
            ...(definition as object),
            faker: smartFields[bestKey!],
          } as JSONSchemaProperty;
      }
    }

    jsonSchema.definitions[model] = modelJsonSchema;
  }

  return jsonSchema;
};
