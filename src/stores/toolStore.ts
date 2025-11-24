import { create } from 'zustand';
import type { Tool, ToolResponse } from '../types';
import { fmemvidApi } from '../lib/fmemvid';

interface ToolState {
  tools: Tool[];
  categories: string[];
  selectedTool: Tool | null;
  selectedCategory: string | null;
  searchQuery: string;
  isLoading: boolean;
  error: string | null;
  executionHistory: ToolResponse[];
  lastResult: ToolResponse | null;

  // Actions
  fetchTools: () => Promise<void>;
  selectTool: (tool: Tool | null) => void;
  setCategory: (category: string | null) => void;
  setSearchQuery: (query: string) => void;
  executeTool: (toolName: string, args: Record<string, unknown>) => Promise<ToolResponse>;
  clearError: () => void;
  clearLastResult: () => void;
}

export const useToolStore = create<ToolState>((set) => ({
  tools: [],
  categories: [],
  selectedTool: null,
  selectedCategory: null,
  searchQuery: '',
  isLoading: false,
  error: null,
  executionHistory: [],
  lastResult: null,

  fetchTools: async () => {
    set({ isLoading: true, error: null });
    try {
      const tools = await fmemvidApi.getTools();
      const categories = [...new Set(tools.map((t) => t.category))].sort();
      set({ tools, categories, isLoading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Failed to fetch tools',
        isLoading: false,
      });
    }
  },

  selectTool: (tool) => set({ selectedTool: tool }),

  setCategory: (category) => set({ selectedCategory: category }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  executeTool: async (toolName, args) => {
    set({ isLoading: true, error: null });
    try {
      const result = await fmemvidApi.executeTool({
        tool: toolName,
        arguments: args,
        request_id: `exec_${Date.now()}`,
      });
      set((state) => ({
        executionHistory: [result, ...state.executionHistory].slice(0, 50),
        lastResult: result,
        isLoading: false,
      }));
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to execute tool';
      set({ error, isLoading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
  clearLastResult: () => set({ lastResult: null }),
}));

// Selector for filtered tools
export const useFilteredTools = () => {
  const { tools, selectedCategory, searchQuery } = useToolStore();

  return tools.filter((tool) => {
    const matchesCategory = !selectedCategory || tool.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });
};
