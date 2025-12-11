/**
 * Chimera Gate - OpenAI API Compatible Gateway for Claude Agent SDK
 *
 * This service provides OpenAI API compatible endpoints that internally
 * route to Claude Agent SDK for actual inference.
 */

import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import { serve } from '@hono/node-server';
import { config } from './config.js';
import { authMiddleware } from './middleware/auth.js';
import { modelsRouter } from './routes/models.js';
import { chatRouter } from './routes/chat.js';
import { completionsRouter } from './routes/completions.js';

const app = new Hono();

// Global middleware
app.use('*', cors());
if (config.debug) {
  app.use('*', logger());
}

// Health check endpoint (no auth required)
app.get('/health', (c) => c.json({ status: 'ok', service: 'chimera-gate' }));

// API v1 routes with auth middleware
const v1 = new Hono();
v1.use('*', authMiddleware);
v1.route('/models', modelsRouter);
v1.route('/chat', chatRouter);
v1.route('/completions', completionsRouter);

app.route('/v1', v1);

// Root endpoint
app.get('/', (c) =>
  c.json({
    name: 'Chimera Gate',
    description: 'OpenAI API Compatible Gateway for Claude Agent SDK',
    version: '1.0.0',
    endpoints: {
      models: '/v1/models',
      chat: '/v1/chat/completions',
      completions: '/v1/completions',
    },
  })
);

// 404 handler
app.notFound((c) =>
  c.json(
    {
      error: {
        message: `Endpoint not found: ${c.req.method} ${c.req.path}`,
        type: 'invalid_request_error',
        param: null,
        code: 'endpoint_not_found',
      },
    },
    404
  )
);

// Error handler
app.onError((err, c) => {
  console.error('[Server] Unhandled error:', err);
  return c.json(
    {
      error: {
        message: 'Internal server error',
        type: 'api_error',
        param: null,
        code: 'internal_error',
      },
    },
    500
  );
});

// Start server
const serverUrl = `http://localhost:${config.port}`;

console.log(`
╔═══════════════════════════════════════════════════════════╗
║                      CHIMERA GATE                         ║
║        OpenAI API Compatible Gateway for Claude           ║
╠═══════════════════════════════════════════════════════════╣
║  Server: ${serverUrl.padEnd(49)}║
║  Debug:  ${(config.debug ? 'ON' : 'OFF').padEnd(49)}║
╠═══════════════════════════════════════════════════════════╣
║  Endpoints:                                               ║
║    GET  /v1/models           - List available models      ║
║    POST /v1/chat/completions - Chat completion API        ║
║    POST /v1/completions      - Legacy completion API      ║
╚═══════════════════════════════════════════════════════════╝
`);

serve({
  fetch: app.fetch,
  port: config.port,
});
