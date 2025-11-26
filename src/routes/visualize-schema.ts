import { visualizeMongooseSchema } from '../controllers/schema-visualization-controllers.js';
import { Hono } from 'hono';

export const schemaVisualizationRouter = new Hono();

schemaVisualizationRouter.post('/mongoose', visualizeMongooseSchema);
