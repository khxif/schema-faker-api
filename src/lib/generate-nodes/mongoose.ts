export const generateNodesForMongooseSchema = (schema: JSONSchema) => {
  const definitions = schema.definitions || {};
  let nodes = [];

  const stepX = 350;
  const stepY = 250;
  const maxCols = 3;

  let x = 0;
  let y = 0;
  let col = 0;

  for (const [modelName, modelDef] of Object.entries(definitions)) {
    const fields = Object.entries(modelDef.properties).map(
      ([fieldName, fieldDef]: [string, ExtendedJSONSchema]) => ({
        title: fieldName,
        type:
          fieldName === '_id' ? 'ObjectId' : fieldDef['x-ref'] ?? fieldDef.format ?? fieldDef.type,
      }),
    );

    nodes.push({
      id: modelName,
      position: { x, y },
      type: 'databaseSchema',
      data: {
        label: modelName,
        schema: fields,
      },
    });

    col++;
    if (col >= maxCols) {
      col = 0;
      x = 0;
      y += stepY;
    } else {
      x += stepX;
    }
  }

  return nodes;
};
