import { Hono } from 'hono';
import { visualizeMongooseSchema } from '../controllers/schema-visualization-controllers.js';

export const schemaVisualizationRouter = new Hono();

schemaVisualizationRouter.post('/mongoose', visualizeMongooseSchema);
