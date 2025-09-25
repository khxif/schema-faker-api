import { Hono } from 'hono';
import {
  createMockAPI,
  deleteMockAPI,
  getAPIEndpoint,
  getMockAPIs,
} from '../controllers/mock-api-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const mockAPIRoutes = new Hono();

mockAPIRoutes.get('/', verifyToken, verifyUser, getMockAPIs);
mockAPIRoutes.post('/', verifyToken, verifyUser, createMockAPI);
mockAPIRoutes.delete('/:id', verifyToken, verifyUser, deleteMockAPI);

mockAPIRoutes.get('/:userId/:path{.*}', getAPIEndpoint);
