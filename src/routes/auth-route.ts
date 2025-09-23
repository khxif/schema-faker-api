import { Hono } from 'hono';
import { getAuthMe, googleLogin } from '../controllers/auth-controllers.js';

export const authRouter = new Hono();

authRouter.get('/me', getAuthMe);
authRouter.post('/login/google', googleLogin);
