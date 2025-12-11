import { Context, Next } from 'hono';
import { config } from '../config.js';
import type { OpenAIErrorResponse } from '../types/openai.js';

/**
 * API Key validation middleware
 * Validates the Bearer token in Authorization header
 */
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader) {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'Missing Authorization header',
        type: 'invalid_request_error',
        param: null,
        code: 'missing_authorization',
      },
    };
    return c.json(error, 401);
  }

  const [type, token] = authHeader.split(' ');

  if (type !== 'Bearer' || !token) {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'Invalid Authorization header format. Expected: Bearer <token>',
        type: 'invalid_request_error',
        param: null,
        code: 'invalid_authorization_format',
      },
    };
    return c.json(error, 401);
  }

  if (token !== config.apiKey) {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'Invalid API key',
        type: 'authentication_error',
        param: null,
        code: 'invalid_api_key',
      },
    };
    return c.json(error, 401);
  }

  await next();
}
