import { Hono } from 'hono';
import { getAPIEndpoint } from '../controllers/mock-api-controllers.js';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
} from '../controllers/mock-data-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', verifyToken, verifyUser, generateMongooseMockData);
mockDataRouter.post('/seed/mongoose', verifyToken, verifyUser, seedMongooseMockData);
mockDataRouter.post('/prisma', verifyToken, verifyUser, generatePrismaMockData);

mockDataRouter.get('/:userId/:path{.*}', getAPIEndpoint);
