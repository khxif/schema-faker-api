export function toScalarJsonSchema(schema: JSONSchema) {
  const scalarJSONSchema: JSONSchema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    definitions: {},
  };

  for (const [model, definition] of Object.entries(schema.definitions)) {
    scalarJSONSchema.definitions[model] = {
      type: 'object',
      properties: {},
    };
    
    for (const [field, prop] of Object.entries(definition.properties)) {
      if (scalarTypes.includes((prop as JSONSchemaProperty).type)) {
        scalarJSONSchema.definitions[model].properties[field] = prop;
      }
    }
  }
  return scalarJSONSchema;
}

const scalarTypes = ['string', 'number', 'boolean', 'integer', 'null'];
