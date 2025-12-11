/**
 * POST /v1/chat/completions endpoint
 * Handles OpenAI ChatCompletion API compatible requests
 */

import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { config, AVAILABLE_MODELS } from '../config.js';
import { openaiToClaude, claudeToOpenai } from '../converters/index.js';
import {
  executeClaudeQuery,
  executeClaudeQueryStreaming,
} from '../services/claudeAgent.js';
import type {
  OpenAIChatCompletionRequest,
  OpenAIChatCompletionChunk,
  OpenAIErrorResponse,
} from '../types/openai.js';

const chatRouter = new Hono();

chatRouter.post('/completions', async (c) => {
  let body: OpenAIChatCompletionRequest;

  try {
    body = await c.req.json<OpenAIChatCompletionRequest>();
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
  if (!body.messages || !Array.isArray(body.messages)) {
    const error: OpenAIErrorResponse = {
      error: {
        message: 'messages is required and must be an array',
        type: 'invalid_request_error',
        param: 'messages',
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

  if (config.debug) {
    console.log('[Chat] Received request:', {
      model,
      messageCount: body.messages.length,
      stream: body.stream,
      temperature: body.temperature,
      maxTokens: body.max_tokens,
    });
  }

  // Convert OpenAI format to Claude format
  const claudeRequest = openaiToClaude(body.messages, model);

  try {
    if (body.stream) {
      // Handle streaming response
      return streamSSE(c, async (stream) => {
        const id = `chatcmpl-${generateId()}`;
        const created = Math.floor(Date.now() / 1000);

        // Send initial chunk with role
        const initialChunk: OpenAIChatCompletionChunk = {
          id,
          object: 'chat.completion.chunk',
          created,
          model,
          choices: [
            {
              index: 0,
              delta: { role: 'assistant' },
              finish_reason: null,
            },
          ],
        };
        await stream.writeSSE({ data: JSON.stringify(initialChunk) });

        // Stream content from Claude
        const generator = executeClaudeQueryStreaming({
          prompt: claudeRequest.prompt,
          model: claudeRequest.model,
          systemPrompt: claudeRequest.systemPrompt,
          maxTokens: body.max_tokens,
          temperature: body.temperature,
        });

        for await (const chunk of generator) {
          if (chunk.type === 'content' && chunk.content) {
            const contentChunk: OpenAIChatCompletionChunk = {
              id,
              object: 'chat.completion.chunk',
              created,
              model,
              choices: [
                {
                  index: 0,
                  delta: { content: chunk.content },
                  finish_reason: null,
                },
              ],
            };
            await stream.writeSSE({ data: JSON.stringify(contentChunk) });
          } else if (chunk.type === 'done') {
            // Send final chunk with finish_reason
            const finalChunk: OpenAIChatCompletionChunk = {
              id,
              object: 'chat.completion.chunk',
              created,
              model,
              choices: [
                {
                  index: 0,
                  delta: {},
                  finish_reason: 'stop',
                },
              ],
            };
            await stream.writeSSE({ data: JSON.stringify(finalChunk) });
            await stream.writeSSE({ data: '[DONE]' });
          }
        }
      });
    } else {
      // Handle non-streaming response
      const result = await executeClaudeQuery({
        prompt: claudeRequest.prompt,
        model: claudeRequest.model,
        systemPrompt: claudeRequest.systemPrompt,
        maxTokens: body.max_tokens,
        temperature: body.temperature,
      });

      const response = claudeToOpenai(result.content, model, result.usage);

      if (config.debug) {
        console.log('[Chat] Sending response:', {
          id: response.id,
          contentLength: result.content.length,
          usage: response.usage,
        });
      }

      return c.json(response);
    }
  } catch (error) {
    console.error('[Chat] Error processing request:', error);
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

export { chatRouter };
