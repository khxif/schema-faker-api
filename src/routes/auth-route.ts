import { Hono } from 'hono';
import { getAuthMe, googleLogin } from '../controllers/auth-controllers.js';
import { verifyToken } from '../middlewares/verify-token.js';

export const authRouter = new Hono();

authRouter.get('/me', verifyToken, getAuthMe);
authRouter.post('/login/google', googleLogin);
