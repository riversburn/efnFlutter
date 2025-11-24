import {
  PanelLeftClose,
  PanelLeft,
  Settings,
  Wifi,
  WifiOff,
  Bot,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useChatStore } from '../stores/chatStore';
import { useToolStore } from '../stores/toolStore';

export function Header() {
  const { sidebarOpen, toggleSidebar, wsConnected, toggleSettings } = useAppStore();
  const { ollamaConnected } = useChatStore();
  const { tools } = useToolStore();

  return (
    <header className="h-14 bg-dark-card border-b border-dark-border flex items-center justify-between px-4">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-2 hover:bg-dark-elevated rounded-lg transition-colors"
          title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
        >
          {sidebarOpen ? (
            <PanelLeftClose className="w-5 h-5 text-gray-400" />
          ) : (
            <PanelLeft className="w-5 h-5 text-gray-400" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-flutter-blue to-flutter-light rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">F</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">fmemvid</h1>
            <p className="text-xs text-gray-500">Flutter Assistant</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Tool count */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-dark-elevated rounded-lg">
          <Wrench className="w-4 h-4 text-purple-400" />
          <span className="text-sm text-gray-300">{tools.length} tools</span>
        </div>

        {/* Connection status */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
              ollamaConnected ? 'bg-green-500/10' : 'bg-red-500/10'
            }`}
            title={ollamaConnected ? 'Ollama connected' : 'Ollama disconnected'}
          >
            <Bot
              className={`w-4 h-4 ${
                ollamaConnected ? 'text-green-400' : 'text-red-400'
              }`}
            />
            <span
              className={`text-xs ${
                ollamaConnected ? 'text-green-400' : 'text-red-400'
              }`}
            >
              Ollama
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
              wsConnected ? 'bg-green-500/10' : 'bg-red-500/10'
            }`}
            title={wsConnected ? 'WebSocket connected' : 'WebSocket disconnected'}
          >
            {wsConnected ? (
              <Wifi className="w-4 h-4 text-green-400" />
            ) : (
              <WifiOff className="w-4 h-4 text-red-400" />
            )}
            <span
              className={`text-xs ${
                wsConnected ? 'text-green-400' : 'text-red-400'
              }`}
            >
              WS
            </span>
          </div>
        </div>

        {/* Settings */}
        <button
          onClick={toggleSettings}
          className="p-2 hover:bg-dark-elevated rounded-lg transition-colors"
          title="Settings"
        >
          <Settings className="w-5 h-5 text-gray-400" />
        </button>
      </div>
    </header>
  );
}
