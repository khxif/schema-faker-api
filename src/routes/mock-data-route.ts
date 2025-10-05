import { Hono } from 'hono';
import { getAPIEndpoint } from '../controllers/mock-api-controllers.js';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
} from '../controllers/mock-data-controllers.js';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', generateMongooseMockData);
mockDataRouter.post('/seed/mongoose', seedMongooseMockData);
mockDataRouter.post('/prisma', generatePrismaMockData);
mockDataRouter.get('/:userId/:path{.*}', getAPIEndpoint);
