/**
 * Claude Agent SDK wrapper module
 * Encapsulates all interactions with the Claude Agent SDK
 */

import { query, type SDKResultMessage } from '@anthropic-ai/claude-code';
import { config } from '../config.js';

export interface ClaudeQueryOptions {
  prompt: string;
  model?: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ClaudeQueryResult {
  content: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

/**
 * Type guard to check if result message has 'result' field (success subtype)
 */
function isSuccessResult(
  message: SDKResultMessage
): message is SDKResultMessage & { subtype: 'success'; result: string } {
  return message.subtype === 'success';
}

/**
 * Build full prompt with system prompt and conversation history
 */
function buildFullPrompt(prompt: string, systemPrompt?: string): string {
  if (!systemPrompt) {
    return prompt;
  }
  // Combine system prompt with user prompt
  return `${systemPrompt}\n\n---\n\nUser request: ${prompt}`;
}

/**
 * Execute a query against Claude Agent SDK
 */
export async function executeClaudeQuery(
  options: ClaudeQueryOptions
): Promise<ClaudeQueryResult> {
  const { prompt, model, systemPrompt, maxTokens } = options;

  // Build full prompt with system context
  const fullPrompt = buildFullPrompt(prompt, systemPrompt);

  if (config.debug) {
    console.log('[ClaudeAgent] Executing query:', {
      prompt: fullPrompt.substring(0, 100) + (fullPrompt.length > 100 ? '...' : ''),
      model,
      hasSystemPrompt: !!systemPrompt,
      maxTokens,
    });
  }

  try {
    const result = query({
      prompt: fullPrompt,
      options: {
        model,
        maxTurns: 1,
        allowedTools: [],
        permissionMode: 'bypassPermissions',
        stderr: (data: string) => {
          if (config.debug) {
            console.error('[ClaudeAgent] stderr:', data);
          }
        },
      },
    });

    let content = '';
    let usage: ClaudeQueryResult['usage'];

    for await (const message of result) {
      if (config.debug) {
        console.log('[ClaudeAgent] Received message type:', message.type);
      }

      if (message.type === 'assistant') {
        // Extract text content from assistant message
        const assistantMessage = message.message;
        if (assistantMessage && assistantMessage.content) {
          for (const block of assistantMessage.content) {
            if (block.type === 'text') {
              content += block.text;
            }
          }
        }
      } else if (message.type === 'result') {
        // Extract usage information from result
        if (message.usage) {
          usage = {
            inputTokens: message.usage.input_tokens || 0,
            outputTokens: message.usage.output_tokens || 0,
          };
        }
        // Also capture result text if we didn't get assistant content
        if (!content && isSuccessResult(message)) {
          content = message.result;
        }
      }
    }

    if (config.debug) {
      console.log('[ClaudeAgent] Response content length:', content.length);
      console.log('[ClaudeAgent] Usage:', usage);
    }

    return { content, usage };
  } catch (error) {
    console.error('[ClaudeAgent] Error executing query:', error);
    throw error;
  }
}

/**
 * Execute a streaming query against Claude Agent SDK
 * Returns an async generator that yields content chunks
 */
export async function* executeClaudeQueryStreaming(
  options: ClaudeQueryOptions
): AsyncGenerator<{ type: 'content' | 'done'; content?: string; usage?: ClaudeQueryResult['usage'] }> {
  const { prompt, model, systemPrompt } = options;

  // Build full prompt with system context
  const fullPrompt = buildFullPrompt(prompt, systemPrompt);

  if (config.debug) {
    console.log('[ClaudeAgent] Executing streaming query:', {
      prompt: fullPrompt.substring(0, 100) + (fullPrompt.length > 100 ? '...' : ''),
      model,
      hasSystemPrompt: !!systemPrompt,
    });
  }

  try {
    const result = query({
      prompt: fullPrompt,
      options: {
        model,
        maxTurns: 1,
        allowedTools: [],
        permissionMode: 'bypassPermissions',
        stderr: (data: string) => {
          if (config.debug) {
            console.error('[ClaudeAgent] stderr:', data);
          }
        },
      },
    });

    let usage: ClaudeQueryResult['usage'];

    for await (const message of result) {
      if (message.type === 'assistant') {
        const assistantMessage = message.message;
        if (assistantMessage && assistantMessage.content) {
          for (const block of assistantMessage.content) {
            if (block.type === 'text') {
              yield { type: 'content', content: block.text };
            }
          }
        }
      } else if (message.type === 'result') {
        if (message.usage) {
          usage = {
            inputTokens: message.usage.input_tokens || 0,
            outputTokens: message.usage.output_tokens || 0,
          };
        }
      }
    }

    yield { type: 'done', usage };
  } catch (error) {
    console.error('[ClaudeAgent] Error in streaming query:', error);
    throw error;
  }
}
