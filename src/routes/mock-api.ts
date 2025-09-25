import { Hono } from 'hono';
import {
  createMockAPI,
  deleteMockAPI,
  getAPIEndpoint,
  getMockAPIs,
} from '../controllers/mock-api-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const mockAPIRouter = new Hono();

mockAPIRouter.get('/', verifyToken, verifyUser, getMockAPIs);
mockAPIRouter.post('/', verifyToken, verifyUser, createMockAPI);
mockAPIRouter.delete('/:id', verifyToken, verifyUser, deleteMockAPI);

mockAPIRouter.get('/:userId/:path{.*}', getAPIEndpoint);
