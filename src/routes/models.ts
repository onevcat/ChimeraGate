/**
 * GET /v1/models endpoint
 * Returns the list of available Claude models in OpenAI format
 */

import { Hono } from 'hono';
import { AVAILABLE_MODELS } from '../config.js';
import type { OpenAIModel, OpenAIModelListResponse } from '../types/openai.js';

const modelsRouter = new Hono();

modelsRouter.get('/', (c) => {
  const created = Math.floor(Date.now() / 1000);

  const models: OpenAIModel[] = AVAILABLE_MODELS.map((id) => ({
    id,
    object: 'model',
    created,
    owned_by: 'anthropic',
  }));

  const response: OpenAIModelListResponse = {
    object: 'list',
    data: models,
  };

  return c.json(response);
});

// GET /v1/models/:model - Get specific model info
modelsRouter.get('/:model', (c) => {
  const modelId = c.req.param('model');
  const created = Math.floor(Date.now() / 1000);

  if (!AVAILABLE_MODELS.includes(modelId as (typeof AVAILABLE_MODELS)[number])) {
    return c.json(
      {
        error: {
          message: `Model '${modelId}' not found`,
          type: 'invalid_request_error',
          param: 'model',
          code: 'model_not_found',
        },
      },
      404
    );
  }

  const model: OpenAIModel = {
    id: modelId,
    object: 'model',
    created,
    owned_by: 'anthropic',
  };

  return c.json(model);
});

export { modelsRouter };
