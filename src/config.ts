// Configuration module for Chimera Gate

export interface Config {
  port: number;
  apiKey: string;
  defaultModel: string;
  debug: boolean;
}

export const config: Config = {
  port: parseInt(process.env.CHIMERA_PORT || '3000', 10),
  apiKey: process.env.CHIMERA_API_KEY || 'chimera-key-123',
  defaultModel: process.env.CHIMERA_DEFAULT_MODEL || 'claude-sonnet-4-5',
  debug: process.env.CHIMERA_DEBUG === 'true',
};

// Available Claude models exposed as OpenAI-compatible model IDs
export const AVAILABLE_MODELS = [
  'claude-sonnet-4-5',
  'claude-opus-4-5',
  'claude-haiku-4-5',
] as const;

export type ModelId = (typeof AVAILABLE_MODELS)[number];

// Map from exposed model ID to Claude Agent SDK model parameter
export const MODEL_MAP: Record<ModelId, string> = {
  'claude-sonnet-4-5': 'sonnet',
  'claude-opus-4-5': 'opus',
  'claude-haiku-4-5': 'haiku',
};
