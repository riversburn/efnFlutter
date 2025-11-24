import { X, RefreshCw, Server, Bot, Database } from 'lucide-react';
import { useAppStore } from '../stores/appStore';
import { useChatStore } from '../stores/chatStore';
import { useToolStore } from '../stores/toolStore';
import clsx from 'clsx';

export function Settings() {
  const { settingsOpen, toggleSettings, wsConnected, initWebSocket } = useAppStore();
  const {
    ollamaConnected,
    currentModel,
    availableModels,
    setModel,
    checkOllamaConnection,
    fetchModels,
  } = useChatStore();
  const { tools, fetchTools, isLoading } = useToolStore();

  if (!settingsOpen) return null;

  const handleRefreshConnection = async () => {
    await Promise.all([checkOllamaConnection(), fetchModels(), fetchTools()]);
    initWebSocket();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={toggleSettings}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-dark-card border border-dark-border rounded-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-border">
          <h2 className="text-lg font-semibold text-white">Settings</h2>
          <button
            onClick={toggleSettings}
            className="p-1.5 hover:bg-dark-elevated rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6">
          {/* Connection Status */}
          <section>
            <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
              <Server className="w-4 h-4" />
              Connection Status
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-dark-elevated rounded-lg">
                <div className="flex items-center gap-2">
                  <div
                    className={clsx(
                      'w-2 h-2 rounded-full',
                      wsConnected ? 'bg-green-400' : 'bg-red-400'
                    )}
                  />
                  <span className="text-sm text-gray-300">fmemvid Server</span>
                </div>
                <span className="text-xs text-gray-500">
                  {wsConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-dark-elevated rounded-lg">
                <div className="flex items-center gap-2">
                  <div
                    className={clsx(
                      'w-2 h-2 rounded-full',
                      ollamaConnected ? 'bg-green-400' : 'bg-red-400'
                    )}
                  />
                  <span className="text-sm text-gray-300">Ollama</span>
                </div>
                <span className="text-xs text-gray-500">
                  {ollamaConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>

              <button
                onClick={handleRefreshConnection}
                disabled={isLoading}
                className="btn-secondary w-full flex items-center justify-center gap-2"
              >
                <RefreshCw
                  className={clsx('w-4 h-4', isLoading && 'animate-spin')}
                />
                Refresh Connections
              </button>
            </div>
          </section>

          {/* Model Selection */}
          <section>
            <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
              <Bot className="w-4 h-4" />
              AI Model
            </h3>
            <select
              value={currentModel}
              onChange={(e) => setModel(e.target.value)}
              className="input"
              disabled={!ollamaConnected}
            >
              {availableModels.length > 0 ? (
                availableModels.map((model) => (
                  <option key={model.name} value={model.name}>
                    {model.name}
                  </option>
                ))
              ) : (
                <option value={currentModel}>{currentModel}</option>
              )}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              Select the Ollama model to use for chat
            </p>
          </section>

          {/* Tools Info */}
          <section>
            <h3 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
              <Database className="w-4 h-4" />
              Tools Registry
            </h3>
            <div className="p-3 bg-dark-elevated rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-300">Total Tools</span>
                <span className="text-sm font-medium text-white">
                  {tools.length}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {[...new Set(tools.map((t) => t.category))].slice(0, 5).map((cat) => (
                  <span
                    key={cat}
                    className="px-2 py-0.5 bg-dark-card text-xs text-gray-400 rounded"
                  >
                    {cat}
                  </span>
                ))}
                {[...new Set(tools.map((t) => t.category))].length > 5 && (
                  <span className="px-2 py-0.5 text-xs text-gray-500">
                    +{[...new Set(tools.map((t) => t.category))].length - 5} more
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Server URLs */}
          <section>
            <h3 className="text-sm font-medium text-gray-400 mb-3">
              Server Configuration
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">fmemvid API</span>
                <code className="text-gray-300 font-mono text-xs">
                  http://localhost:8000
                </code>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">WebSocket</span>
                <code className="text-gray-300 font-mono text-xs">
                  ws://localhost:8000/ws
                </code>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Ollama</span>
                <code className="text-gray-300 font-mono text-xs">
                  http://localhost:11434
                </code>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border">
          <p className="text-xs text-gray-500 text-center">
            fmemvid Flutter Assistant v1.0.0
          </p>
        </div>
      </div>
    </div>
  );
}
