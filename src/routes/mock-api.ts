import { createMockAPI, deleteMockAPI, getMockAPIs } from '../controllers/mock-api-controllers.js';
import { TryCatch } from '../lib/try-catch.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';
import { Hono } from 'hono';

export const mockAPIRouter = new Hono();

mockAPIRouter.get('/', verifyToken, verifyUser, TryCatch(getMockAPIs));
mockAPIRouter.post('/', verifyToken, verifyUser, TryCatch(createMockAPI));
mockAPIRouter.delete('/:id', verifyToken, verifyUser, TryCatch(deleteMockAPI));
