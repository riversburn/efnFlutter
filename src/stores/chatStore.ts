import { create } from 'zustand';
import type { ChatMessage, OllamaMessage, OllamaModel, ToolResponse } from '../types';
import { VISION_MODELS } from '../types';
import { ollamaApi, buildSystemPrompt, parseToolCalls, cleanContent } from '../lib/ollama';
import { fmemvidApi } from '../lib/fmemvid';
import { useToolStore } from './toolStore';

interface ChatState {
  messages: ChatMessage[];
  isStreaming: boolean;
  currentModel: string;
  availableModels: OllamaModel[];
  ollamaConnected: boolean;
  abortController: AbortController | null;
  pendingToolCalls: { tool: string; args: Record<string, unknown> }[];
  toolResults: ToolResponse[];
  pendingImages: string[]; // Base64 images waiting to be sent

  // Actions
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  updateLastMessage: (content: string) => void;
  sendMessage: (content: string, images?: string[]) => Promise<void>;
  stopStreaming: () => void;
  clearChat: () => void;
  setModel: (model: string) => void;
  checkOllamaConnection: () => Promise<void>;
  fetchModels: () => Promise<void>;
  executeToolCalls: (toolCalls: { tool: string; arguments: Record<string, unknown> }[]) => Promise<void>;
  addPendingImage: (base64: string) => void;
  removePendingImage: (index: number) => void;
  clearPendingImages: () => void;
  isVisionModel: () => boolean;
}

const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isStreaming: false,
  currentModel: 'qwen2.5:3b',
  availableModels: [],
  ollamaConnected: false,
  abortController: null,
  pendingToolCalls: [],
  toolResults: [],
  pendingImages: [],

  addMessage: (message) => {
    const newMessage: ChatMessage = {
      ...message,
      id: generateId(),
      timestamp: new Date(),
    };
    set((state) => ({
      messages: [...state.messages, newMessage],
    }));
  },

  updateLastMessage: (content) => {
    set((state) => {
      const messages = [...state.messages];
      const lastIndex = messages.length - 1;
      if (lastIndex >= 0 && messages[lastIndex].role === 'assistant') {
        messages[lastIndex] = {
          ...messages[lastIndex],
          content,
        };
      }
      return { messages };
    });
  },

  executeToolCalls: async (toolCalls) => {
    const { addMessage } = get();
    const toolStore = useToolStore.getState();

    for (const call of toolCalls) {
      try {
        // Add a system message showing tool execution
        addMessage({
          role: 'system',
          content: `Executing tool: **${call.tool}**\nArguments: \`${JSON.stringify(call.arguments)}\``,
        });

        // Execute the tool
        const result = await fmemvidApi.executeTool({
          tool: call.tool,
          arguments: call.arguments,
          request_id: `chat_${Date.now()}`,
        });

        // Update tool store with result
        toolStore.executionHistory.unshift(result);
        set((state) => ({
          toolResults: [...state.toolResults, result],
        }));

        // Store the result for display
        useToolStore.setState({
          lastResult: result,
          executionHistory: [result, ...toolStore.executionHistory].slice(0, 50),
        });

        if (result.success) {
          addMessage({
            role: 'system',
            content: `Tool **${call.tool}** executed successfully. Check the Output tab for results.`,
          });
        } else {
          addMessage({
            role: 'system',
            content: `Tool **${call.tool}** failed: ${result.error}`,
          });
        }
      } catch (err) {
        addMessage({
          role: 'system',
          content: `Failed to execute **${call.tool}**: ${err instanceof Error ? err.message : 'Unknown error'}`,
        });
      }
    }
  },

  sendMessage: async (content, images) => {
    const { currentModel, messages, addMessage, updateLastMessage, executeToolCalls, pendingImages, isVisionModel } = get();
    const tools = useToolStore.getState().tools;

    // Use provided images or pending images
    const messagImages = images || pendingImages;
    const hasImages = messagImages.length > 0;

    // Add user message with images
    addMessage({ role: 'user', content, images: hasImages ? messagImages : undefined });

    // Clear pending images after adding to message
    if (!images && pendingImages.length > 0) {
      set({ pendingImages: [] });
    }

    // Create placeholder for assistant response
    addMessage({ role: 'assistant', content: '', isStreaming: true });

    // Build system prompt with tools
    const systemPrompt = buildSystemPrompt(tools);

    // Prepare messages for Ollama - include images for vision models
    const useVision = isVisionModel() && hasImages;
    const ollamaMessages: OllamaMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages
        .filter(m => m.role !== 'system') // Skip system messages from tool executions
        .map((m) => ({
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
          images: useVision && m.images ? m.images : undefined,
        })),
      { role: 'user', content, images: useVision ? messagImages : undefined },
    ];

    const controller = new AbortController();
    set({ isStreaming: true, abortController: controller });

    try {
      let fullResponse = '';

      for await (const token of ollamaApi.streamChat(
        currentModel,
        ollamaMessages,
        controller.signal
      )) {
        fullResponse += token;
        updateLastMessage(fullResponse);
      }

      // Parse tool calls from response
      const toolCalls = parseToolCalls(fullResponse);

      // Clean the response for display (remove tool_call blocks)
      const cleanedResponse = cleanContent(fullResponse);
      updateLastMessage(cleanedResponse || fullResponse);

      // Mark streaming as complete
      set((state) => {
        const messages = [...state.messages];
        const lastIndex = messages.length - 1;
        if (lastIndex >= 0) {
          messages[lastIndex] = {
            ...messages[lastIndex],
            isStreaming: false,
          };
        }
        return { messages, isStreaming: false, abortController: null };
      });

      // Execute any tool calls found
      if (toolCalls.length > 0) {
        await executeToolCalls(toolCalls);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        set((state) => {
          const messages = [...state.messages];
          const lastIndex = messages.length - 1;
          if (lastIndex >= 0) {
            messages[lastIndex] = {
              ...messages[lastIndex],
              content: messages[lastIndex].content + '\n\n*[Response stopped]*',
              isStreaming: false,
            };
          }
          return { messages, isStreaming: false, abortController: null };
        });
      } else {
        set((state) => {
          const messages = [...state.messages];
          const lastIndex = messages.length - 1;
          if (lastIndex >= 0) {
            messages[lastIndex] = {
              ...messages[lastIndex],
              content: `Error: ${err instanceof Error ? err.message : 'Failed to get response'}`,
              isStreaming: false,
            };
          }
          return { messages, isStreaming: false, abortController: null };
        });
      }
    }
  },

  stopStreaming: () => {
    const { abortController } = get();
    if (abortController) {
      abortController.abort();
    }
  },

  clearChat: () => set({ messages: [], toolResults: [] }),

  setModel: (model) => set({ currentModel: model }),

  checkOllamaConnection: async () => {
    const connected = await ollamaApi.checkHealth();
    set({ ollamaConnected: connected });
  },

  fetchModels: async () => {
    const models = await ollamaApi.getModels();
    set({ availableModels: models });
    // Set fmemvid:latest as default if available
    const fmemvidModel = models.find(m => m.name.includes('fmemvid'));
    if (fmemvidModel) {
      set({ currentModel: fmemvidModel.name });
    } else if (models.length > 0 && !get().currentModel) {
      set({ currentModel: models[0].name });
    }
  },

  addPendingImage: (base64) => {
    set((state) => ({
      pendingImages: [...state.pendingImages, base64],
    }));
  },

  removePendingImage: (index) => {
    set((state) => ({
      pendingImages: state.pendingImages.filter((_, i) => i !== index),
    }));
  },

  clearPendingImages: () => set({ pendingImages: [] }),

  isVisionModel: () => {
    const { currentModel } = get();
    return VISION_MODELS.some(vm => currentModel.toLowerCase().includes(vm.toLowerCase()));
  },
}));
