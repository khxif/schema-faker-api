import { Hono } from 'hono';
import { getAPIEndpoint } from '../controllers/mock-api-controllers.js';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
  seedPrismaMockData,
} from '../controllers/mock-data-controllers.js';
import { TryCatch } from '../lib/try-catch.js';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', TryCatch(generateMongooseMockData));
mockDataRouter.post('/seed/mongoose', TryCatch(seedMongooseMockData));
mockDataRouter.post('/prisma', TryCatch(generatePrismaMockData));
mockDataRouter.post('/seed/prisma', TryCatch(seedPrismaMockData));

mockDataRouter.get('/:userId/:path{.*}', TryCatch(getAPIEndpoint));
