import { getAPIEndpoint } from '@/controllers/mock-api-controllers.js';
import {
  generateMongooseMockData,
  generatePrismaMockData,
  seedMongooseMockData,
  // seedPrismaMockData,
} from '@/controllers/mock-data-controllers.js';
import { TryCatch } from '@/lib/try-catch.js';
import { verifyToken } from '@/middlewares/verify-token.js';
import { verifyUser } from '@/middlewares/verify-user.js';
import { Hono } from 'hono';

export const mockDataRouter = new Hono();

mockDataRouter.post('/mongoose', TryCatch(generateMongooseMockData));
mockDataRouter.post('/seed/mongoose', verifyToken, verifyUser, TryCatch(seedMongooseMockData));
mockDataRouter.post('/prisma', TryCatch(generatePrismaMockData));
// mockDataRouter.post('/seed/prisma', verifyToken, verifyUser, TryCatch(seedPrismaMockData));

mockDataRouter.get('/:userId/:path{.*}', TryCatch(getAPIEndpoint));
