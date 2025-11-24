import { create } from 'zustand';
import { FmemvidWebSocket } from '../lib/fmemvid';

type Panel = 'chat' | 'tools' | 'output';

interface AppState {
  // Connection
  fmemvidConnected: boolean;
  wsConnected: boolean;
  wsClient: FmemvidWebSocket | null;

  // UI State
  sidebarOpen: boolean;
  activePanel: Panel;
  toolExecutorOpen: boolean;
  settingsOpen: boolean;

  // Actions
  initWebSocket: () => void;
  disconnectWebSocket: () => void;
  setFmemvidConnected: (connected: boolean) => void;
  toggleSidebar: () => void;
  setActivePanel: (panel: Panel) => void;
  toggleToolExecutor: () => void;
  toggleSettings: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  fmemvidConnected: false,
  wsConnected: false,
  wsClient: null,
  sidebarOpen: true,
  activePanel: 'chat',
  toolExecutorOpen: false,
  settingsOpen: false,

  initWebSocket: () => {
    const existingClient = get().wsClient;
    if (existingClient) {
      existingClient.disconnect();
    }

    const client = new FmemvidWebSocket((connected) => {
      set({ wsConnected: connected });
    });

    client.connect();
    set({ wsClient: client });
  },

  disconnectWebSocket: () => {
    const client = get().wsClient;
    if (client) {
      client.disconnect();
      set({ wsClient: null, wsConnected: false });
    }
  },

  setFmemvidConnected: (connected) => set({ fmemvidConnected: connected }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  setActivePanel: (panel) => set({ activePanel: panel }),

  toggleToolExecutor: () =>
    set((state) => ({ toolExecutorOpen: !state.toolExecutorOpen })),

  toggleSettings: () => set((state) => ({ settingsOpen: !state.settingsOpen })),
}));
