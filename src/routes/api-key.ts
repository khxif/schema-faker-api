import { Hono } from 'hono';
import { createApiKey } from '../controllers/api-key-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const apiKeyRouter = new Hono();

apiKeyRouter.post('/', verifyToken, verifyUser, createApiKey);
