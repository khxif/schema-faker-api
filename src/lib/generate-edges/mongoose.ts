interface Edge {
  id: string;
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
}

export const generateEdgesForMongooseSchema = (schema: JSONSchema) => {
  const definitions = schema.definitions;
  let edges: Edge[] = [];

  for (const [modelName, modelDef] of Object.entries(definitions)) {
    Object.entries(modelDef.properties).forEach(
      ([propName, propValue]: [string, ExtendedJSONSchema]) => {
        if (propValue['x-ref']) {
          edges.push({
            id: `${modelName}-${propValue['x-ref']}-${propName}`,
            source: modelName,
            target: propValue['x-ref'],
            sourceHandle: propName,
            targetHandle: '_id',
          });
        } else if (propValue.type === 'array' && propValue.items?.['x-ref']) {
          edges.push({
            id: `${modelName}-${propValue.items['x-ref']}-${propName}`,
            source: modelName,
            target: propValue.items['x-ref'],
            sourceHandle: propName,
            targetHandle: '_id',
          });
        }
      },
    );
  }

  return edges;
};
