import { faker } from '@faker-js/faker';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { JSONSchemaFaker as jsf } from 'json-schema-faker';

import { config } from '@/config/config.js';
import { errorHandler } from '@/lib/error-handler.js';
import { rateLimit } from '@/lib/rate-limiter.js';

import { adminAuthRouter } from '@/routes/admin-auth.js';
import { adminRouter } from '@/routes/admin.js';
import { apiKeyRouter } from '@/routes/api-key.js';
import { authRouter } from '@/routes/auth.js';
import { mockAPIRouter } from '@/routes/mock-api.js';
import { mockDataRouter } from '@/routes/mock-data.js';
import { schemaVisualizationRouter } from '@/routes/visualize-schema.js';

jsf.extend('faker', () => faker);
jsf.option({
  alwaysFakeOptionals: true,
  useExamplesValue: false,
  failOnInvalidTypes: false,
  failOnInvalidFormat: false,
  ignoreMissingRefs: true,
  refDepthMax: 1,
});

const app = new Hono().basePath('/api');

app.use(logger());
app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);
app.use('*', rateLimit);

app.options('*', c => {
  return c.text('');
});

app.get('/', c => c.json({ message: 'Hello from ZchemaCraft!' }));

app.route('/admin', adminRouter);
app.route('/admin/auth', adminAuthRouter);

app.route('/auth', authRouter);
app.route('/api-keys', apiKeyRouter);
app.route('/mock-api', mockAPIRouter);
app.route('/mock-data', mockDataRouter);
app.route('/visualize-schema', schemaVisualizationRouter);

app.onError(errorHandler);

serve({ fetch: app.fetch, port: config.port }, info => {
  console.log(`Server is running on http://localhost:${info.port}`);
});
