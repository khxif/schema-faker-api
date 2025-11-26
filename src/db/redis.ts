import { config } from '../config/config.js';
import { Redis } from '@upstash/redis';

export const redis = new Redis({
  url: config.upstashRedisRestUrl,
  token: config.upstashRedisRestToken,
});
