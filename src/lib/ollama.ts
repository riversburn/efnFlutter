import type { OllamaMessage, OllamaModel, Tool } from '../types';

const OLLAMA_URL = 'http://localhost:11434';

export const ollamaApi = {
  async getModels(): Promise<OllamaModel[]> {
    try {
      const res = await fetch(`${OLLAMA_URL}/api/tags`);
      if (!res.ok) throw new Error('Failed to fetch models');
      const data = await res.json();
      return data.models || [];
    } catch {
      return [];
    }
  },

  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetch(`${OLLAMA_URL}/api/tags`);
      return res.ok;
    } catch {
      return false;
    }
  },

  async *streamChat(
    model: string,
    messages: OllamaMessage[],
    signal?: AbortSignal
  ): AsyncGenerator<string, void, unknown> {
    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Ollama error: ${res.status}`);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(Boolean);

      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.message?.content) {
            yield json.message.content;
          }
        } catch {
          // Skip invalid JSON lines
        }
      }
    }
  },
};

// Build system prompt with available tools
export function buildSystemPrompt(tools: Tool[]): string {
  // Priority tools for code generation (most commonly needed)
  const priorityTools = [
    'generate_flutter_widget',
    'generate_feature',
    'generate_ui_component',
    'generate_theme',
    'generate_bloc_pattern',
    'setup_state_management',
    'generate_api_client',
    'extract_theme_from_screenshot',
    'analyze_project',
  ];

  // Build compact tool list - priority tools with params, others just names
  const priorityList = tools
    .filter(t => priorityTools.includes(t.name))
    .map(t => {
      const schema = t.params_schema as Record<string, any> | undefined;
      const params = schema?.properties
        ? Object.keys(schema.properties).join(', ')
        : '';
      return `- ${t.name} [${params}]`;
    })
    .join('\n');

  const otherTools = tools
    .filter(t => !priorityTools.includes(t.name))
    .map(t => t.name)
    .join(', ');

  return `You are fmemvid. You ONLY output tool_call blocks. Never write code.

IMPORTANT: For UIs with multiple sections, output MULTIPLE tool_call blocks - one for each component.

RULES:
1. NEVER write Flutter/Dart code
2. NEVER write shell commands
3. Output MULTIPLE tool_call blocks for complex UIs
4. Keep explanations SHORT

KEY TOOLS:
${priorityList}

OTHER: ${otherTools}

FORMAT:
\`\`\`tool_call
{"tool": "name", "arguments": {}}
\`\`\`

EXAMPLE - UI with header, cards, list:
\`\`\`tool_call
{"tool": "generate_feature", "arguments": {"featureType": "profile", "name": "HomeScreen"}}
\`\`\`
\`\`\`tool_call
{"tool": "generate_ui_component", "arguments": {"componentType": "card", "name": "HeaderCard"}}
\`\`\`
\`\`\`tool_call
{"tool": "generate_ui_component", "arguments": {"componentType": "card", "name": "InfoCard"}}
\`\`\`
\`\`\`tool_call
{"tool": "generate_ui_component", "arguments": {"componentType": "list", "name": "ItemList"}}
\`\`\``;
}

// Parse tool calls from AI response
export interface ParsedToolCall {
  tool: string;
  arguments: Record<string, unknown>;
}

export function parseToolCalls(content: string): ParsedToolCall[] {
  const toolCalls: ParsedToolCall[] = [];
  const regex = /```tool_call\s*([\s\S]*?)```/g;

  let match;
  while ((match = regex.exec(content)) !== null) {
    try {
      const json = JSON.parse(match[1].trim());
      if (json.tool) {
        toolCalls.push({
          tool: json.tool,
          arguments: json.arguments || {},
        });
      }
    } catch (e) {
      console.error('Failed to parse tool call:', e);
    }
  }

  return toolCalls;
}

// Remove tool call blocks from content for display
export function cleanContent(content: string): string {
  return content.replace(/```tool_call\s*[\s\S]*?```/g, '').trim();
}
