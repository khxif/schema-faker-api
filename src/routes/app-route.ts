import { Hono } from 'hono';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
} from '../controllers/app-controllers.js';

export const appRouter = new Hono();

appRouter.post('/mongoose', generateMongooseMockData);
appRouter.post('/seed/mongoose', seedMongooseMockData);
appRouter.post('/prisma', generatePrismaMockData);
