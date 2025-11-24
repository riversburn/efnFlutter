import { useState } from 'react';
import {
  Copy,
  Check,
  Download,
  FileCode,
  ChevronDown,
  ChevronRight,
  X,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useToolStore } from '../stores/toolStore';
import type { ToolResponse } from '../types';
import clsx from 'clsx';

interface CodeFileProps {
  filename: string;
  content: string;
  language?: string;
}

function CodeFile({ filename, content, language = 'dart' }: CodeFileProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="border border-dark-border rounded-lg overflow-hidden">
      <div
        className="flex items-center justify-between px-3 py-2 bg-dark-elevated cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          )}
          <FileCode className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-mono text-gray-300">{filename}</span>
        </div>

        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={handleCopy}
            className="p-1.5 hover:bg-dark-card rounded transition-colors"
            title="Copy code"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4 text-gray-400" />
            )}
          </button>
          <button
            onClick={handleDownload}
            className="p-1.5 hover:bg-dark-card rounded transition-colors"
            title="Download file"
          >
            <Download className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <SyntaxHighlighter
          language={language}
          style={oneDark}
          customStyle={{
            margin: 0,
            borderRadius: 0,
            fontSize: '0.8rem',
            maxHeight: '400px',
          }}
          showLineNumbers
        >
          {content}
        </SyntaxHighlighter>
      )}
    </div>
  );
}

interface ResultViewerProps {
  result: ToolResponse;
}

function ResultViewer({ result }: ResultViewerProps) {
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');

  // Extract code files from result
  const extractFiles = (data: Record<string, unknown>): CodeFileProps[] => {
    const files: CodeFileProps[] = [];

    const processValue = (key: string, value: unknown) => {
      if (typeof value === 'string' && value.length > 100) {
        // Determine language from key
        let language = 'dart';
        if (key.includes('yaml') || key.includes('pubspec')) language = 'yaml';
        if (key.includes('json')) language = 'json';
        if (key.includes('xml') || key.includes('manifest')) language = 'xml';
        if (key.includes('gradle')) language = 'groovy';

        // Create filename from key
        let filename = key;
        if (!filename.includes('.')) {
          filename = `${key}.dart`;
        }

        files.push({ filename, content: value, language });
      }
    };

    // Recursively find code content
    const traverse = (obj: Record<string, unknown>, prefix = '') => {
      for (const [key, value] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}_${key}` : key;

        if (typeof value === 'string') {
          processValue(fullKey, value);
        } else if (value && typeof value === 'object' && !Array.isArray(value)) {
          traverse(value as Record<string, unknown>, fullKey);
        }
      }
    };

    traverse(data);
    return files;
  };

  const files = extractFiles(result.result);

  return (
    <div className="space-y-4">
      {/* View Mode Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setViewMode('formatted')}
          className={clsx(
            'px-3 py-1.5 text-sm rounded-lg transition-colors',
            viewMode === 'formatted'
              ? 'bg-blue-500/20 text-blue-400'
              : 'bg-dark-elevated text-gray-400 hover:text-white'
          )}
        >
          Formatted
        </button>
        <button
          onClick={() => setViewMode('raw')}
          className={clsx(
            'px-3 py-1.5 text-sm rounded-lg transition-colors',
            viewMode === 'raw'
              ? 'bg-blue-500/20 text-blue-400'
              : 'bg-dark-elevated text-gray-400 hover:text-white'
          )}
        >
          Raw JSON
        </button>
      </div>

      {viewMode === 'formatted' ? (
        files.length > 0 ? (
          <div className="space-y-3">
            {files.map((file, index) => (
              <CodeFile key={index} {...file} />
            ))}
          </div>
        ) : (
          <div className="p-4 bg-dark-elevated rounded-lg">
            <pre className="text-sm text-gray-300 whitespace-pre-wrap">
              {JSON.stringify(result.result, null, 2)}
            </pre>
          </div>
        )
      ) : (
        <SyntaxHighlighter
          language="json"
          style={oneDark}
          customStyle={{
            borderRadius: '0.5rem',
            fontSize: '0.8rem',
          }}
        >
          {JSON.stringify(result, null, 2)}
        </SyntaxHighlighter>
      )}
    </div>
  );
}

export function CodeOutput() {
  const { lastResult, executionHistory, clearLastResult } = useToolStore();
  const [showHistory, setShowHistory] = useState(false);

  if (!lastResult && executionHistory.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 bg-dark-elevated rounded-2xl flex items-center justify-center mb-4">
          <FileCode className="w-8 h-8 text-gray-500" />
        </div>
        <h3 className="text-lg font-medium text-gray-300 mb-2">No Output Yet</h3>
        <p className="text-sm text-gray-500 max-w-sm">
          Execute a tool from the sidebar or ask the assistant to generate code.
          Results will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-border">
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-white">Output</h3>
          {lastResult && (
            <span
              className={clsx(
                'px-2 py-0.5 text-xs rounded',
                lastResult.success
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-red-500/20 text-red-400'
              )}
            >
              {lastResult.success ? 'Success' : 'Error'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {executionHistory.length > 1 && (
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={clsx(
                'px-3 py-1.5 text-sm rounded-lg transition-colors',
                showHistory
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'bg-dark-elevated text-gray-400 hover:text-white'
              )}
            >
              History ({executionHistory.length})
            </button>
          )}
          {lastResult && (
            <button
              onClick={clearLastResult}
              className="p-1.5 hover:bg-dark-elevated rounded-lg transition-colors"
              title="Clear output"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {showHistory ? (
          <div className="space-y-4">
            {executionHistory.map((result, index) => (
              <div
                key={index}
                className="p-3 bg-dark-card border border-dark-border rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-300">
                    {result.tool}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(result.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <ResultViewer result={result} />
              </div>
            ))}
          </div>
        ) : lastResult ? (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-gray-400">Tool:</span>
              <span className="text-sm font-medium text-white">
                {lastResult.tool}
              </span>
              <span className="text-xs text-gray-500">
                {new Date(lastResult.timestamp).toLocaleTimeString()}
              </span>
            </div>

            {lastResult.error ? (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-sm text-red-400">{lastResult.error}</p>
              </div>
            ) : (
              <ResultViewer result={lastResult} />
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
