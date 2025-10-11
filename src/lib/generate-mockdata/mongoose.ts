import { JSONSchemaFaker as jsf, type Schema } from 'json-schema-faker';
import mongoose from 'mongoose';

export async function generateStructuredMongooseMockData(jsonSchema: JSONSchema) {
  const mockData: Record<string, Record<string, unknown>[]> = {};

  for (const key of Object.keys(jsonSchema.definitions)) {
    const def = jsonSchema.definitions[key];

    // remove _id from schema so jsf doesn't generate a conflicting one
    if (def?.properties && def.properties['_id']) {
      delete def.properties['_id'];
    }

    const arraySchema: Schema = {
      type: 'array',
      minItems: 5,
      maxItems: 10,
      items: { $ref: `#/definitions/${key}` },
      definitions: jsonSchema.definitions,
    };

    const data = await jsf.generate(arraySchema as Schema);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mockData[key] = data.map((item: any) => ({
      _id: new mongoose.Types.ObjectId(),
      ...item,
    }));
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
