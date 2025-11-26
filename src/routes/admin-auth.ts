import { adminLogin, adminSignUp } from '../controllers/admin-auth-controllers.js';
import { TryCatch } from '../lib/try-catch.js';
import { Hono } from 'hono';

export const adminAuthRouter = new Hono();

adminAuthRouter.post('/login', TryCatch(adminLogin));
adminAuthRouter.post('/sign-up', TryCatch(adminSignUp));
