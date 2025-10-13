import type { AttributeArgument, Schema as PrismaASTSchema } from '@mrleebo/prisma-ast';
import { stringSimilarity } from 'string-similarity-js';
import { smartFields } from '../smart-fields.js';
import { normalizeKey } from '../utils.js';

export function prismaToJsonSchema(schema: PrismaASTSchema) {
  const jsonSchema: JSONSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions: {},
  };

  schema.list.forEach(model => {
    if (model.type !== 'model') return;

    const modelDef: JSONSchemaDefinition = {
      type: 'object',
      properties: {},
    };

    model.properties?.forEach(property => {
      if (property.type !== 'field') return;

      const fieldType = property.fieldType;
      let newProperty: JSONSchemaProperty;

      const isScalar = !!typeMapping[fieldType as string];
      if (isScalar) {
        newProperty = { type: typeMapping[fieldType as string] };
        if (fieldType === 'DateTime') newProperty.format = 'date-time';
      } else {
        // Relation field
        newProperty = property.array
          ? { type: 'array', items: { $ref: `#/definitions/${fieldType}` } }
          : { $ref: `#/definitions/${fieldType}` };

        newProperty['x-ref'] = fieldType;
        newProperty['x-relation'] = property.array ? '1:N' : '1:1';

        // Extract @relation info if it exists
        const relationAttr = property.attributes?.find(a => a.name === 'relation');
        if (relationAttr) {
          const getArrayArg = (args?: AttributeArgument[], key?: string): string[] | undefined => {
            const arg = args?.find(
              a =>
                a.value &&
                typeof a.value === 'object' &&
                'key' in a.value &&
                (a.value as any).key === key,
            );

            const arrayValue = arg?.value as any;
            if (
              arrayValue &&
              typeof arrayValue.value === 'object' &&
              arrayValue.value.type === 'array'
            ) {
              return arrayValue.value.args?.filter((x: any) => typeof x === 'string');
            }
            return undefined;
          };

          newProperty['x-fields'] = getArrayArg(relationAttr.args, 'fields');
          newProperty['x-references'] = getArrayArg(relationAttr.args, 'references');
        } else {
          // This is the inverse side (no @relation attribute)
          // We'll set x-references to ['id'] by default
          newProperty['x-references'] = ['id'];
        }
      }

      for (const attr of property.attributes || []) {
        if (attr.name === 'default' && attr.args?.length) {
          const firstArg = attr.args[0] as { value: { type: string; name: string } };
          if (
            firstArg.value &&
            typeof firstArg.value === 'object' &&
            firstArg.value.type === 'function'
          ) {
            const fnName = firstArg.value.name;

            if (fnName === 'autoincrement') newProperty['x-autoIncrement'] = true;
            if (fnName === 'uuid') newProperty['x-uuid'] = true;
            if (fnName === 'cuid') newProperty['x-cuid'] = true;
          }
        }
        if (attr.name === 'ObjectId' && attr.kind === 'field' && attr.group === 'db')
          newProperty['x-objectid'] = true;
      }

      // Smart faker field matching
      let bestKey: string | null = null;
      let bestScore = 0;
      for (const smartKey of Object.keys(smartFields)) {
        const score = stringSimilarity(normalizeKey(property.name), smartKey);
        if (score > bestScore) {
          bestScore = score;
          bestKey = smartKey;
        }
      }
      if (bestKey && bestScore > 0.6) newProperty.faker = smartFields[bestKey];

      modelDef.properties[property.name] = newProperty;
    });

    jsonSchema.definitions[model.name] = modelDef;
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
