import { createApiKey, deleteApiKey, getApiKeys } from '../controllers/api-key-controllers.js';
import { TryCatch } from '../lib/try-catch.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { verifyUser } from '../middlewares/verify-user.js';
import { Hono } from 'hono';

export const apiKeyRouter = new Hono();

apiKeyRouter.get('/', verifyToken, verifyUser, TryCatch(getApiKeys));
apiKeyRouter.post('/', verifyToken, verifyUser, TryCatch(createApiKey));
apiKeyRouter.delete('/:id', verifyToken, verifyUser, TryCatch(deleteApiKey));
