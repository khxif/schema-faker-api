import { Hono } from 'hono';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
} from '../controllers/mock-data-controllers.js';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', generateMongooseMockData);
mockDataRouter.post('/seed/mongoose', seedMongooseMockData);
mockDataRouter.post('/prisma', generatePrismaMockData);
