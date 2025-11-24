// Tool Types
export interface Tool {
  name: string;
  category: string;
  description: string;
  qr_code?: string;
  params_schema?: Record<string, ParamSchema>;
  memvid_collections?: string[];
}

export interface ParamSchema {
  type: string;
  description?: string;
  enum?: string[];
  default?: unknown;
  required?: boolean;
  items?: ParamSchema;
}

export interface ToolRequest {
  tool: string;
  arguments: Record<string, unknown>;
  request_id?: string;
}

export interface ToolResponse {
  success: boolean;
  tool: string;
  result: Record<string, unknown>;
  error?: string;
  request_id?: string;
  timestamp: string;
}

// Chat Types
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  toolSuggestions?: ToolSuggestion[];
  isStreaming?: boolean;
  images?: string[]; // Base64 encoded images
}

export interface ToolSuggestion {
  tool: string;
  reason: string;
  suggestedParams?: Record<string, unknown>;
}

// WebSocket Types
export type WSMessageType =
  | 'ping'
  | 'pong'
  | 'execute_tool'
  | 'tool_result'
  | 'register_client'
  | 'welcome'
  | 'broadcast'
  | 'error';

export interface WSMessage {
  type: WSMessageType;
  tool?: string;
  arguments?: Record<string, unknown>;
  request_id?: string;
  payload?: unknown;
  client_type?: string;
  timestamp?: string;
  result?: unknown;
  error?: string;
}

// Server Status
export interface ServerHealth {
  status: string;
  tools_count: number;
  uptime?: number;
  memory_usage?: number;
}

// Category icons mapping
export const TOOL_CATEGORIES: Record<string, { icon: string; color: string }> = {
  'Code Generation': { icon: 'Code2', color: 'text-blue-400' },
  'Widget Tracking': { icon: 'Layers', color: 'text-purple-400' },
  'Visual Editor': { icon: 'Palette', color: 'text-pink-400' },
  'Deployment': { icon: 'Rocket', color: 'text-orange-400' },
  'Visual Design': { icon: 'Brush', color: 'text-rose-400' },
  'Performance': { icon: 'Gauge', color: 'text-yellow-400' },
  'Accessibility': { icon: 'Eye', color: 'text-green-400' },
  'API & Data': { icon: 'Database', color: 'text-cyan-400' },
  'State Management': { icon: 'GitBranch', color: 'text-indigo-400' },
  'Project Analysis': { icon: 'FolderSearch', color: 'text-amber-400' },
  'UI Components': { icon: 'LayoutGrid', color: 'text-teal-400' },
  'Testing': { icon: 'TestTube', color: 'text-lime-400' },
  'Design System': { icon: 'SwatchBook', color: 'text-fuchsia-400' },
  'Package Discovery': { icon: 'Package', color: 'text-sky-400' },
  'Feature Generation': { icon: 'Sparkles', color: 'text-violet-400' },
};

// Ollama Types
export interface OllamaMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: string[]; // Base64 encoded images for vision models
}

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  details?: {
    family?: string;
    parameter_size?: string;
  };
}

// Vision model identifiers
export const VISION_MODELS = [
  'qwen2.5vl',
  'qwen2-vl',
  'minicpm-v',
  'llava',
  'llama3.2-vision',
  'bakllava',
  'moondream',
];
