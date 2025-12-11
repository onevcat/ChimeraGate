/**
 * Format mapping layer for OpenAI <-> Claude conversion
 */

import type { OpenAIMessage, OpenAIChatCompletionResponse, OpenAIUsage } from '../types/openai.js';
import { MODEL_MAP, type ModelId } from '../config.js';

/**
 * Represents converted Claude request format
 */
export interface ClaudeRequest {
  prompt: string;
  model: string;
  systemPrompt?: string;
}

/**
 * Convert OpenAI messages to Claude Agent SDK format
 *
 * OpenAI uses an array of messages with roles (system/user/assistant).
 * Claude Agent SDK takes a single prompt string and optional system prompt.
 * We need to:
 * 1. Extract system message as systemPrompt
 * 2. Format remaining messages into a conversation prompt
 */
export function openaiToClaude(
  messages: OpenAIMessage[],
  model: string
): ClaudeRequest {
  let systemPrompt: string | undefined;
  const conversationParts: string[] = [];

  for (const message of messages) {
    if (message.role === 'system') {
      systemPrompt = message.content;
    } else if (message.role === 'user') {
      conversationParts.push(`Human: ${message.content}`);
    } else if (message.role === 'assistant') {
      conversationParts.push(`Assistant: ${message.content}`);
    }
  }

  // For the last user message, we don't need the "Human:" prefix
  // as it becomes the main prompt
  let lastUserIndex = -1;
  for (let i = conversationParts.length - 1; i >= 0; i--) {
    if (conversationParts[i].startsWith('Human: ')) {
      lastUserIndex = i;
      break;
    }
  }

  let prompt: string;
  if (lastUserIndex !== -1 && lastUserIndex === conversationParts.length - 1) {
    // The last message is from human, use it as the prompt
    prompt = conversationParts[lastUserIndex].replace('Human: ', '');
    if (conversationParts.length > 1) {
      // Include conversation history in system prompt
      const history = conversationParts.slice(0, -1).join('\n\n');
      systemPrompt = systemPrompt
        ? `${systemPrompt}\n\n<conversation_history>\n${history}\n</conversation_history>`
        : `<conversation_history>\n${history}\n</conversation_history>`;
    }
  } else {
    // No user message at the end, just join all
    prompt = conversationParts.join('\n\n') || 'Hello';
  }

  // Map model ID to Claude SDK model parameter
  const claudeModel =
    MODEL_MAP[model as ModelId] || MODEL_MAP['claude-sonnet-4-5'];

  return {
    prompt,
    model: claudeModel,
    systemPrompt,
  };
}

/**
 * Convert Claude response to OpenAI ChatCompletion format
 */
export function claudeToOpenai(
  claudeResult: string,
  model: string,
  usage?: { inputTokens: number; outputTokens: number }
): OpenAIChatCompletionResponse {
  const id = `chatcmpl-${generateId()}`;
  const created = Math.floor(Date.now() / 1000);

  const openaiUsage: OpenAIUsage = usage
    ? {
        prompt_tokens: usage.inputTokens,
        completion_tokens: usage.outputTokens,
        total_tokens: usage.inputTokens + usage.outputTokens,
      }
    : {
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
      };

  return {
    id,
    object: 'chat.completion',
    created,
    model,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: claudeResult,
        },
        finish_reason: 'stop',
      },
    ],
    usage: openaiUsage,
  };
}

/**
 * Generate a random ID for response identification
 */
function generateId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 24; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
