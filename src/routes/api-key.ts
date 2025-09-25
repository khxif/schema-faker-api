import { Hono } from 'hono';
import { createApiKey, deleteApiKey, getApiKeys } from '../controllers/api-key-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';

export const apiKeyRouter = new Hono();

apiKeyRouter.get('/', verifyToken, verifyUser, getApiKeys);
apiKeyRouter.post('/', verifyToken, verifyUser, createApiKey);
apiKeyRouter.delete('/:id', verifyToken, verifyUser, deleteApiKey);
