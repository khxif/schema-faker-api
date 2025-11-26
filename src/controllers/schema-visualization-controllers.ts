import { generateEdgesForMongooseSchema } from '../lib/generate-edges/mongoose.js';
import { generateNodesForMongooseSchema } from '../lib/generate-nodes/mongoose.js';
import { generateMongooseJsonSchema } from '../lib/schema-transformations/mongoose-json-schema.js';
import type { Context } from 'hono';

export async function visualizeMongooseSchema(c: Context) {
  try {
    const { schema } = await c.req.json();
    if (!schema) return c.json({ message: 'Missing Schema' });

    const jsonSchema = generateMongooseJsonSchema(schema);

    const nodes = generateNodesForMongooseSchema(jsonSchema);
    const edges = generateEdgesForMongooseSchema(jsonSchema);

    return c.json({ schema, jsonSchema, nodes, edges });
  } catch (error) {
    console.log(error);
    return c.json({ message: 'Failed to visualize schema' }, 500);
  }
}
