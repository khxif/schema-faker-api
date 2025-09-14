import { JSONSchemaFaker as jsf, type Schema } from 'json-schema-faker';

export async function generateMockData(jsonSchema: JSONSchema) {
  const mockData: Record<string, Record<string, unknown>[]> = {};

  for (const key of Object.keys(jsonSchema.definitions)) {
    const arraySchema: Schema = {
      type: 'array',
      minItems: 5,
      maxItems: 10,
      items: { $ref: `#/definitions/${key}` },
      definitions: jsonSchema.definitions,
    };

    const data = await jsf.generate(arraySchema as Schema);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockData[key] = data.map((item: any) => ({ ...item, _id: item._id || crypto.randomUUID() }));
  }

  for (const modelName of Object.keys(jsonSchema.definitions)) {
    const modelSchema = jsonSchema.definitions[modelName];
    const modelData = mockData[modelName];

    for (const fieldName of Object.keys(modelSchema.properties || {})) {
      const fieldDef = modelSchema.properties![fieldName] as ExtendedJSONSchema;

      if (fieldDef['x-ref']) {
        const refModel = fieldDef['x-ref'];
        if (!mockData[refModel]) continue;

        modelData.forEach(item => {
          const refItem = mockData[refModel][Math.floor(Math.random() * mockData[refModel].length)];
          item[fieldName] = refItem._id;
        });
      }

      if (
        fieldDef.type === 'array' &&
        fieldDef.items &&
        (fieldDef.items as ExtendedJSONSchema)['x-ref']
      ) {
        const refModel = (fieldDef.items as ExtendedJSONSchema)['x-ref'];

        modelData.forEach(item => {
          const refItems = mockData[refModel];
          item[fieldName] = [
            refItems[Math.floor(Math.random() * refItems.length)]._id,
            refItems[Math.floor(Math.random() * refItems.length)]._id,
          ];
        });
      }
    }
  }

  return mockData;
}
