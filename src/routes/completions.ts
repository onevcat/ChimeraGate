/**
 * POST /v1/completions endpoint (legacy)
 * Handles OpenAI legacy Completion API compatible requests
 */

import { Hono } from 'hono';
import { config, AVAILABLE_MODELS } from '../config.js';
import { openaiToClaude, claudeToOpenai } from '../converters/index.js';
import { executeClaudeQuery } from '../services/claudeAgent.js';
import type {
  OpenAICompletionRequest,
  OpenAICompletionResponse,
  OpenAIErrorResponse,
} from '../types/openai.js';

const completionsRouter = new Hono();

completionsRouter.post('/', async (c) => {
  let body: OpenAICompletionRequest;

  try {
    body = await c.req.json<OpenAICompletionRequest>();
  } catch {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'Invalid JSON in request body',
        type: 'invalid_request_error',
        param: null,
        code: 'invalid_json',
      },
    };
    return c.json(error, 400);
  }

  // Validate required fields
  if (!body.prompt) {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'prompt is required',
        type: 'invalid_request_error',
        param: 'prompt',
        code: 'missing_required_field',
      },
    };
    return c.json(error, 400);
  }

  // Use default model if not specified
  const model = body.model || config.defaultModel;

  // Validate model
  if (!AVAILABLE_MODELS.includes(model as (typeof AVAILABLE_MODELS)[number])) {
    const error: OpenAIErrorResponse = {
      error: {
        message: `Model '${model}' is not available. Available models: ${AVAILABLE_MODELS.join(', ')}`,
        type: 'invalid_request_error',
        param: 'model',
        code: 'model_not_found',
      },
    };
    return c.json(error, 400);
  }

  // Convert prompt to messages format (treat as user message)
  const promptText = Array.isArray(body.prompt) ? body.prompt.join('\n') : body.prompt;
  const messages = [{ role: 'user' as const, content: promptText }];

  if (config.debug) {
    console.log('[Completions] Received request:', {
      model,
      promptLength: promptText.length,
      temperature: body.temperature,
      maxTokens: body.max_tokens,
    });
  }

  // Convert to Claude format
  const claudeRequest = openaiToClaude(messages, model);

  try {
    const result = await executeClaudeQuery({
      prompt: claudeRequest.prompt,
      model: claudeRequest.model,
      systemPrompt: claudeRequest.systemPrompt,
      maxTokens: body.max_tokens,
      temperature: body.temperature,
    });

    const id = `cmpl-${generateId()}`;
    const created = Math.floor(Date.now() / 1000);

    const response: OpenAICompletionResponse = {
      id,
      object: 'text_completion',
      created,
      model,
      choices: [
        {
          text: result.content,
          index: 0,
          finish_reason: 'stop',
        },
      ],
      usage: result.usage
        ? {
            prompt_tokens: result.usage.inputTokens,
            completion_tokens: result.usage.outputTokens,
            total_tokens: result.usage.inputTokens + result.usage.outputTokens,
          }
        : {
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0,
          },
    };

    if (config.debug) {
      console.log('[Completions] Sending response:', {
        id: response.id,
        textLength: result.content.length,
        usage: response.usage,
      });
    }

    return c.json(response);
  } catch (error) {
    console.error('[Completions] Error processing request:', error);
    const errorResponse: OpenAIErrorResponse = {
      error: {
        message: error instanceof Error ? error.message : 'Internal server error',
        type: 'api_error',
        param: null,
        code: 'internal_error',
      },
    };
    return c.json(errorResponse, 500);
  }
});

function generateId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 24; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export { completionsRouter };
