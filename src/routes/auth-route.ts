import { Hono } from 'hono';
import { googleLogin } from '../controllers/auth-controllers.js';

export const authRouter = new Hono();

authRouter.post('/login/google', googleLogin);
