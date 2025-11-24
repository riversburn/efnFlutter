import { useEffect, useState } from 'react';
import { MessageSquare, Code2, Eye, Wrench } from 'lucide-react';
import { Header, Sidebar, Chat, ToolExecutor, CodeOutput, Preview, Settings } from './components';
import { useAppStore } from './stores/appStore';
import { useChatStore } from './stores/chatStore';
import { useToolStore } from './stores/toolStore';
import clsx from 'clsx';

type Tab = 'chat' | 'output' | 'preview';

function App() {
  const { initWebSocket, toolExecutorOpen, toggleToolExecutor } = useAppStore();
  const { checkOllamaConnection, fetchModels } = useChatStore();
  const { fetchTools, selectedTool, selectTool } = useToolStore();
  const [activeTab, setActiveTab] = useState<Tab>('chat');

  // Initialize connections on mount
  useEffect(() => {
    const init = async () => {
      await Promise.all([
        checkOllamaConnection(),
        fetchModels(),
        fetchTools(),
      ]);
      initWebSocket();
    };
    init();
  }, [checkOllamaConnection, fetchModels, fetchTools, initWebSocket]);

  // Open tool executor when a tool is selected
  useEffect(() => {
    if (selectedTool && !toolExecutorOpen) {
      toggleToolExecutor();
    }
  }, [selectedTool, toolExecutorOpen, toggleToolExecutor]);

  return (
    <div className="h-screen flex flex-col bg-dark-bg overflow-hidden">
      <Header />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Tab Bar */}
          <div className="flex items-center gap-1 px-4 py-2 bg-dark-card border-b border-dark-border">
            <button
              onClick={() => setActiveTab('chat')}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                activeTab === 'chat'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-dark-elevated'
              )}
            >
              <MessageSquare className="w-4 h-4" />
              Chat
            </button>
            <button
              onClick={() => setActiveTab('output')}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                activeTab === 'output'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-dark-elevated'
              )}
            >
              <Code2 className="w-4 h-4" />
              Output
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                activeTab === 'preview'
                  ? 'bg-purple-500/20 text-purple-400'
                  : 'text-gray-400 hover:text-white hover:bg-dark-elevated'
              )}
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>

            <div className="flex-1" />

            {/* Quick Actions */}
            {selectedTool && (
              <button
                onClick={() => selectTool(null)}
                className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/20 text-purple-400 rounded-lg text-sm"
              >
                <Wrench className="w-4 h-4" />
                {selectedTool.name}
              </button>
            )}
          </div>

          {/* Content Area */}
          <div className="flex-1 flex overflow-hidden">
            {/* Main Panel */}
            <div className="flex-1 overflow-hidden">
              {activeTab === 'chat' ? <Chat /> : activeTab === 'output' ? <CodeOutput /> : <Preview />}
            </div>

            {/* Tool Executor Panel */}
            <ToolExecutor />
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      <Settings />
    </div>
  );
}

export default App;
