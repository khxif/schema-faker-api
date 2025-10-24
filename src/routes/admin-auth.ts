import { Hono } from 'hono';
import { adminLogin, adminSignUp } from '../controllers/admin-auth-controllers.js';
import { TryCatch } from '../lib/try-catch.js';

export const adminAuthRouter = new Hono();

adminAuthRouter.post('/login', TryCatch(adminLogin));
adminAuthRouter.post('/sign-up', TryCatch(adminSignUp));
