import { rateLimiter } from 'hono-rate-limiter';

export const rateLimit = rateLimiter({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-6',
  keyGenerator: c => {
    return c.req.header('x-forwarded-for') || c.req.header('cf-connecting-ip') || 'unknown';
  },
  message: 'Too many requests, please try again later.',
});
