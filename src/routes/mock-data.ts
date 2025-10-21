import { Hono } from 'hono';
import { getAPIEndpoint } from '../controllers/mock-api-controllers.js';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
  seedPrismaMockData,
} from '../controllers/mock-data-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', generateMongooseMockData);
mockDataRouter.post('/seed/mongoose', verifyToken, verifyUser, seedMongooseMockData);
mockDataRouter.post('/prisma', generatePrismaMockData);
mockDataRouter.post('/seed/prisma', verifyToken, verifyUser, seedPrismaMockData);

mockDataRouter.get('/:userId/:path{.*}', getAPIEndpoint);
