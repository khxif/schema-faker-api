import { faker } from '@faker-js/faker';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { JSONSchemaFaker as jsf } from 'json-schema-faker';

import { config } from './config/config.js';
import { rateLimit } from './lib/rate-limiter.js';

import { apiKeyRouter } from './routes/api-key.js';
import { authRouter } from './routes/auth-route.js';
import { mockAPIRouter } from './routes/mock-api.js';
import { mockDataRouter } from './routes/mock-data-route.js';
import { schemaVisualizationRouter } from './routes/visualize-schema.js';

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
app.use('*', cors());
app.use('*', rateLimit);

app.get('/', c => c.json({ message: 'Hello from ZchemaCraft!' }));

app.route('/auth', authRouter);
app.route('/api-keys', apiKeyRouter);
app.route('/mock-api', mockAPIRouter);
app.route('/mock-data', mockDataRouter);
app.route('/visualize-schema', schemaVisualizationRouter);

serve({ fetch: app.fetch, port: config.port }, info => {
  console.log(`Server is running on http://localhost:${info.port}`);
});
