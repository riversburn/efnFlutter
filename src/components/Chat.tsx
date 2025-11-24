import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  StopCircle,
  Trash2,
  Bot,
  User,
  Loader2,
  Copy,
  Check,
  Play,
  Wrench,
  Image as ImageIcon,
  X,
  Upload,
  Eye,
  ChevronDown,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useChatStore } from '../stores/chatStore';
import { useToolStore } from '../stores/toolStore';
import type { ChatMessage } from '../types';
import { VISION_MODELS } from '../types';
import clsx from 'clsx';

interface CodeBlockProps {
  language: string;
  code: string;
}

function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const { executeTool } = useToolStore();

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Check if this looks like a tool suggestion
  const toolMatch = code.match(/tool['":\s]+['"]?(\w+)['"]?/i);

  return (
    <div className="relative group my-3">
      <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleCopy}
          className="p-1.5 bg-dark-elevated rounded hover:bg-dark-border transition-colors"
          title="Copy code"
        >
          {copied ? (
            <Check className="w-4 h-4 text-green-400" />
          ) : (
            <Copy className="w-4 h-4 text-gray-400" />
          )}
        </button>
        {toolMatch && (
          <button
            onClick={() => executeTool(toolMatch[1], {})}
            className="p-1.5 bg-blue-500/20 rounded hover:bg-blue-500/30 transition-colors"
            title={`Execute ${toolMatch[1]}`}
          >
            <Play className="w-4 h-4 text-blue-400" />
          </button>
        )}
      </div>
      <SyntaxHighlighter
        language={language || 'dart'}
        style={oneDark}
        customStyle={{
          margin: 0,
          borderRadius: '0.5rem',
          fontSize: '0.875rem',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

interface MessageBubbleProps {
  message: ChatMessage;
}

function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  // System messages (tool execution)
  if (isSystem) {
    return (
      <div className="flex gap-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/30">
        <div className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0 bg-purple-500/20">
          <Wrench className="w-3 h-3 text-purple-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              components={{
                p({ children }) {
                  return <p className="mb-1 last:mb-0 text-sm text-purple-200">{children}</p>;
                },
                strong({ children }) {
                  return <strong className="font-semibold text-purple-100">{children}</strong>;
                },
                code({ children }) {
                  return (
                    <code className="px-1 py-0.5 bg-purple-500/20 rounded text-xs text-purple-300">
                      {children}
                    </code>
                  );
                },
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'flex gap-3 p-4 rounded-xl',
        isUser ? 'bg-dark-elevated' : 'bg-dark-card border border-dark-border'
      )}
    >
      <div
        className={clsx(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
          isUser
            ? 'bg-blue-500/20'
            : 'bg-gradient-to-br from-purple-500 to-pink-500'
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-blue-400" />
        ) : (
          <Bot className="w-4 h-4 text-white" />
        )}
      </div>

      <div className="flex-1 min-w-0 overflow-hidden">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-gray-300">
            {isUser ? 'You' : 'Assistant'}
          </span>
          <span className="text-xs text-gray-500">
            {message.timestamp.toLocaleTimeString()}
          </span>
          {message.isStreaming && (
            <Loader2 className="w-3 h-3 text-blue-400 animate-spin" />
          )}
        </div>

        {/* Display attached images */}
        {message.images && message.images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.images.map((img, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={`data:image/png;base64,${img}`}
                  alt={`Attached ${idx + 1}`}
                  className="max-w-[200px] max-h-[150px] rounded-lg border border-dark-border object-cover"
                />
              </div>
            ))}
          </div>
        )}

        <div className="prose prose-invert prose-sm max-w-none">
          <ReactMarkdown
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || '');
                const code = String(children).replace(/\n$/, '');

                // Check if it's inline code (no language specified and short)
                if (!match && code.length < 50 && !code.includes('\n')) {
                  return (
                    <code
                      className="px-1.5 py-0.5 bg-dark-elevated rounded text-pink-400 text-sm"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                }

                return <CodeBlock language={match?.[1] || 'dart'} code={code} />;
              },
              p({ children }) {
                return <p className="mb-2 last:mb-0 text-gray-200">{children}</p>;
              },
              ul({ children }) {
                return <ul className="list-disc pl-4 mb-2 text-gray-200">{children}</ul>;
              },
              ol({ children }) {
                return <ol className="list-decimal pl-4 mb-2 text-gray-200">{children}</ol>;
              },
              strong({ children }) {
                return <strong className="font-semibold text-white">{children}</strong>;
              },
              a({ href, children }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:underline"
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {message.content || (message.isStreaming ? '...' : '')}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

// Helper to check if a model is a vision model
function isVisionModelName(modelName: string): boolean {
  return VISION_MODELS.some(vm => modelName.toLowerCase().includes(vm.toLowerCase()));
}

// Model selector component
function ModelSelector() {
  const { currentModel, availableModels, setModel } = useChatStore();
  const [isOpen, setIsOpen] = useState(false);

  // Categorize models
  const textModels = availableModels.filter(m => !isVisionModelName(m.name));
  const visionModels = availableModels.filter(m => isVisionModelName(m.name));
  const isVision = isVisionModelName(currentModel);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-dark-elevated border border-dark-border rounded-lg text-sm hover:bg-dark-card transition-colors"
      >
        {isVision ? (
          <Eye className="w-4 h-4 text-purple-400" />
        ) : (
          <Bot className="w-4 h-4 text-blue-400" />
        )}
        <span className="text-gray-200 max-w-[150px] truncate">{currentModel}</span>
        <ChevronDown className={clsx('w-4 h-4 text-gray-400 transition-transform', isOpen && 'rotate-180')} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-64 bg-dark-card border border-dark-border rounded-lg shadow-xl z-20 max-h-80 overflow-y-auto">
            {textModels.length > 0 && (
              <>
                <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b border-dark-border flex items-center gap-2">
                  <Bot className="w-3 h-3" /> Text Models
                </div>
                {textModels.map((model) => (
                  <button
                    key={model.name}
                    onClick={() => { setModel(model.name); setIsOpen(false); }}
                    className={clsx(
                      'w-full px-3 py-2 text-left text-sm hover:bg-dark-elevated transition-colors',
                      currentModel === model.name && 'bg-blue-500/10 text-blue-400'
                    )}
                  >
                    {model.name}
                  </button>
                ))}
              </>
            )}
            {visionModels.length > 0 && (
              <>
                <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b border-dark-border flex items-center gap-2">
                  <Eye className="w-3 h-3" /> Vision Models
                </div>
                {visionModels.map((model) => (
                  <button
                    key={model.name}
                    onClick={() => { setModel(model.name); setIsOpen(false); }}
                    className={clsx(
                      'w-full px-3 py-2 text-left text-sm hover:bg-dark-elevated transition-colors',
                      currentModel === model.name && 'bg-purple-500/10 text-purple-400'
                    )}
                  >
                    {model.name}
                  </button>
                ))}
              </>
            )}
            {availableModels.length === 0 && (
              <div className="px-3 py-4 text-sm text-gray-500 text-center">
                No models available
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function Chat() {
  const [input, setInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
    clearChat,
    ollamaConnected,
    currentModel,
    pendingImages,
    addPendingImage,
    removePendingImage,
    isVisionModel,
  } = useChatStore();

  const isVision = isVisionModel();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  // Convert file to base64
  const fileToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data:image/xxx;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }, []);

  // Handle file selection
  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        const base64 = await fileToBase64(file);
        addPendingImage(base64);
      }
    }
  }, [fileToBase64, addPendingImage]);

  // Handle paste event for images
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            const base64 = await fileToBase64(file);
            addPendingImage(base64);
          }
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [fileToBase64, addPendingImage]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    await handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasText = input.trim().length > 0;
    const hasImages = pendingImages.length > 0;

    // Allow sending if there's text OR images (for vision models)
    if ((!hasText && !hasImages) || isStreaming || !ollamaConnected) return;

    const message = input.trim() || (hasImages ? 'Analyze this image and suggest what Flutter tools to use' : '');
    setInput('');
    await sendMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div
      className="flex flex-col h-full relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-dark-bg/90 border-2 border-dashed border-purple-500 flex items-center justify-center">
          <div className="text-center">
            <Upload className="w-12 h-12 text-purple-400 mx-auto mb-2" />
            <p className="text-lg text-purple-300">Drop images here</p>
            <p className="text-sm text-gray-400">PNG, JPG, GIF supported</p>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {/* Header with model selector */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-dark-border">
        <ModelSelector />
        {isVision && (
          <div className="flex items-center gap-2 text-xs text-purple-400">
            <Eye className="w-3 h-3" />
            <span>Vision mode - paste or drop images</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-flutter-blue to-purple-500 rounded-2xl flex items-center justify-center mb-4">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Flutter Development Assistant
            </h2>
            <p className="text-gray-400 max-w-md">
              Ask me anything about Flutter development. I can help you generate
              widgets, set up state management, create themes, and use any of the
              53 development tools available.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 justify-center">
              {[
                'Generate a login screen',
                'Set up Riverpod',
                'Create a dark theme',
                'Analyze my project',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setInput(suggestion)}
                  className="px-3 py-1.5 bg-dark-elevated border border-dark-border rounded-lg text-sm text-gray-300 hover:bg-dark-card hover:border-gray-600 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-dark-border p-4">
        {/* Pending images preview */}
        {pendingImages.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3 p-2 bg-dark-elevated rounded-lg">
            {pendingImages.map((img, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={`data:image/png;base64,${img}`}
                  alt={`Pending ${idx + 1}`}
                  className="w-16 h-16 object-cover rounded-lg border border-dark-border"
                />
                <button
                  onClick={() => removePendingImage(idx)}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                ollamaConnected
                  ? isVision
                    ? `Message ${currentModel}... (paste or drop images)`
                    : `Message ${currentModel}...`
                  : 'Ollama not connected...'
              }
              disabled={!ollamaConnected}
              className="input resize-none min-h-[44px] max-h-[200px] pr-12"
              rows={1}
            />
          </div>

          <div className="flex gap-2">
            {/* Image upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={clsx(
                'p-2 rounded-lg transition-colors',
                isVision
                  ? 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-400'
                  : 'hover:bg-dark-elevated text-gray-400'
              )}
              title="Attach image"
            >
              <ImageIcon className="w-5 h-5" />
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="btn-secondary flex items-center gap-2"
              >
                <StopCircle className="w-4 h-4" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={(!input.trim() && pendingImages.length === 0) || !ollamaConnected}
                className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                className="p-2 hover:bg-dark-elevated rounded-lg transition-colors"
                title="Clear chat"
              >
                <Trash2 className="w-5 h-5 text-gray-400" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
