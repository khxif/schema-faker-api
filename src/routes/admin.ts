import { Hono } from 'hono';
import { verifyToken } from '../middlewares/verify-token.js';

export const adminRouter = new Hono();

adminRouter.get('/overview', verifyToken);
