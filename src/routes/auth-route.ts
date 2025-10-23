import { Hono } from 'hono';
import { getAuthMe, googleLogin } from '../controllers/auth-controllers.js';
import { TryCatch } from '../lib/try-catch.js';
import { verifyToken } from '../middlewares/verify-token.js';

export const authRouter = new Hono();

authRouter.get('/me', verifyToken, TryCatch(getAuthMe));
authRouter.post('/login/google', TryCatch(googleLogin));
