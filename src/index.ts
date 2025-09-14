import { faker } from '@faker-js/faker';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { JSONSchemaFaker as jsf } from 'json-schema-faker';
import { rateLimit } from './lib/rate-limiter.js';
import { appRouter } from './routes/app-route.js';
import { serve } from '@hono/node-server';

jsf.extend('faker', () => faker);
jsf.format('age', () => faker.number.int({ min: 0, max: 119 }));

jsf.option({
  alwaysFakeOptionals: true,
  useExamplesValue: false,
  failOnInvalidTypes: false,
  failOnInvalidFormat: false,
  ignoreMissingRefs: true,
  refDepthMax: 1,
});

const app = new Hono().basePath('/api');

app.use('*', cors({
    origin: (origin) => {
      return origin.endsWith('.localhost:3000')
        ? origin
        : 'http://localhost:3000';
    },
  }));
app.use('*', rateLimit);

app.get('/', c => c.json({ message: 'Hello from Hono!' }));

app.route('/mock-data', appRouter);

serve(
  {
    fetch: app.fetch,
    port: 8888,
  },
  info => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
