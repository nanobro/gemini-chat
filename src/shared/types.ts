export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  attachments?: string[];
  timestamp: number;
  model?: string;
  stats?: {
    totalTokens: number;
    inputTokens: number;
    outputTokens: number;
    durationMs: number;
  };
}

export interface ConversationMeta {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  lastModel?: string;
}

export interface Settings {
  model: string;
  authMethod: 'oauth' | 'api-key' | 'vertex';
  apiKey: string;
  theme: 'light' | 'dark' | 'system';
  fontSize: number;
  sendOnEnter: boolean;
  cliPath: string;
}

export interface CliStatus {
  installed: boolean;
  version?: string;
  path?: string;
}

export interface StreamEvent {
  type: 'init' | 'chunk' | 'complete' | 'error';
  content?: string;
  model?: string;
  stats?: Message['stats'];
  error?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  model: 'auto',
  authMethod: 'oauth',
  apiKey: '',
  theme: 'system',
  fontSize: 14,
  sendOnEnter: true,
  cliPath: '',
};

export const AVAILABLE_MODELS = [
  { value: 'auto', label: 'Auto (Recommended)' },
  { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
];
