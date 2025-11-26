import { getDashboardOverview } from '../controllers/admin-controllers.js';
import { TryCatch } from '../lib/try-catch.js';
import { verifyAdmin } from '../middlewares/verify-admin.js';
import { verifyToken } from '../middlewares/verify-token.js';
import { Hono } from 'hono';

export const adminRouter = new Hono();

adminRouter.get('/overview', verifyToken, verifyAdmin, TryCatch(getDashboardOverview));
