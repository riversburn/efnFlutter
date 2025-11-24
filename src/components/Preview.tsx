import { useState, useEffect, useRef } from 'react';
import {
  Eye,
  Play,
  Square,
  RefreshCw,
  Settings,
  AlertCircle,
  CheckCircle,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { useToolStore } from '../stores/toolStore';
import { fmemvidApi } from '../lib/fmemvid';
import clsx from 'clsx';

interface PreviewStatus {
  server_running: boolean;
  server_url: string | null;
  project_path: string;
  default_project: string;
}

export function Preview() {
  const { lastResult } = useToolStore();
  const [code, setCode] = useState('');
  const [widgetName, setWidgetName] = useState('GeneratedWidget');
  const [previewStatus, setPreviewStatus] = useState<PreviewStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Extract code from lastResult
  useEffect(() => {
    if (!lastResult) return;

    const extractCode = (data: Record<string, unknown>): { code: string; name: string } | null => {
      // Try to find code in result
      for (const [key, value] of Object.entries(data)) {
        if (typeof value === 'string' && value.includes('import ') && value.includes('Widget')) {
          // Extract widget name from code
          const match = value.match(/class\s+(\w+)\s+extends/);
          const name = match ? match[1] : 'GeneratedWidget';
          return { code: value, name };
        }

        if (value && typeof value === 'object' && !Array.isArray(value)) {
          const result = extractCode(value as Record<string, unknown>);
          if (result) return result;
        }
      }
      return null;
    };

    const extracted = extractCode(lastResult.result);
    if (extracted) {
      setCode(extracted.code);
      setWidgetName(extracted.name);
    }
  }, [lastResult]);

  // Fetch preview status on mount
  useEffect(() => {
    fetchPreviewStatus();
  }, []);

  const fetchPreviewStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const result = await fmemvidApi.executeTool({
        tool: 'get_preview_status',
        arguments: {},
        request_id: `status_${Date.now()}`,
      });

      if (result.success && result.result) {
        setPreviewStatus(result.result as PreviewStatus);
      }
    } catch (err) {
      console.error('Failed to fetch preview status:', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const handleStartServer = async () => {
    setIsStarting(true);
    setError(null);
    try {
      // First ensure project is initialized
      await fmemvidApi.executeTool({
        tool: 'init_preview_project',
        arguments: { createIfMissing: true },
        request_id: `init_${Date.now()}`,
      });

      // Then start server
      const result = await fmemvidApi.executeTool({
        tool: 'start_preview_server',
        arguments: {},
        request_id: `start_${Date.now()}`,
      });

      if (result.success) {
        setSuccess('Preview server started!');
        setTimeout(() => setSuccess(null), 3000);
        await fetchPreviewStatus();
      } else {
        setError(result.error || 'Failed to start server');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start server');
    } finally {
      setIsStarting(false);
    }
  };

  const handleStopServer = async () => {
    setIsStopping(true);
    setError(null);
    try {
      const result = await fmemvidApi.executeTool({
        tool: 'stop_preview_server',
        arguments: {},
        request_id: `stop_${Date.now()}`,
      });

      if (result.success) {
        setSuccess('Preview server stopped');
        setTimeout(() => setSuccess(null), 3000);
        await fetchPreviewStatus();
      } else {
        setError(result.error || 'Failed to stop server');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stop server');
    } finally {
      setIsStopping(false);
    }
  };

  const handleSendToPreview = async () => {
    if (!code) {
      setError('No code to preview');
      return;
    }

    setIsSending(true);
    setError(null);
    try {
      const result = await fmemvidApi.executeTool({
        tool: 'write_preview_widget',
        arguments: {
          code,
          widgetName,
          previewName: widgetName,
          group: 'Generated',
        },
        request_id: `preview_${Date.now()}`,
      });

      if (result.success) {
        setSuccess('Code sent to preview!');
        setTimeout(() => setSuccess(null), 3000);

        // Refresh iframe if server is running
        if (previewStatus?.server_running && iframeRef.current) {
          iframeRef.current.src = iframeRef.current.src;
        }
      } else {
        setError(result.error || 'Failed to send to preview');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send to preview');
    } finally {
      setIsSending(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRefresh = () => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  };

  if (isLoadingStatus) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-border">
        <div className="flex items-center gap-3">
          <Eye className="w-5 h-5 text-purple-400" />
          <h3 className="font-semibold text-white">Flutter Widget Preview</h3>
        </div>

        <div className="flex items-center gap-2">
          {previewStatus?.server_running ? (
            <>
              <span className="flex items-center gap-2 text-sm text-green-400">
                <CheckCircle className="w-4 h-4" />
                Server Running
              </span>
              <button
                onClick={handleRefresh}
                className="p-2 hover:bg-dark-elevated rounded-lg transition-colors"
                title="Refresh preview"
              >
                <RefreshCw className="w-4 h-4 text-gray-400" />
              </button>
              <button
                onClick={handleStopServer}
                disabled={isStopping}
                className="flex items-center gap-2 px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm hover:bg-red-500/30 transition-colors disabled:opacity-50"
              >
                {isStopping ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
                Stop
              </button>
            </>
          ) : (
            <button
              onClick={handleStartServer}
              disabled={isStarting}
              className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm hover:bg-green-500/30 transition-colors disabled:opacity-50"
            >
              {isStarting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Start Server
            </button>
          )}
        </div>
      </div>

      {/* Error/Success Messages */}
      {(error || success) && (
        <div className="p-3 mx-4 mt-3">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <p className="text-sm text-green-400">{success}</p>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side - Code Editor */}
        <div className="flex-1 flex flex-col border-r border-dark-border">
          <div className="flex items-center justify-between px-4 py-2 border-b border-dark-border bg-dark-elevated">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-300">Widget Code</span>
              <input
                type="text"
                value={widgetName}
                onChange={(e) => setWidgetName(e.target.value)}
                className="px-2 py-1 bg-dark-card border border-dark-border rounded text-sm text-white"
                placeholder="Widget name"
              />
            </div>
            <div className="flex items-center gap-2">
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
                onClick={handleSendToPreview}
                disabled={!code || isSending}
                className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/20 text-purple-400 rounded-lg text-sm hover:bg-purple-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                Send to Preview
              </button>
            </div>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 p-4 bg-dark-bg text-gray-200 font-mono text-sm resize-none focus:outline-none"
            placeholder="Paste or generate Flutter widget code here..."
            spellCheck={false}
          />
        </div>

        {/* Right Side - Preview Iframe */}
        <div className="flex-1 flex flex-col bg-dark-elevated">
          <div className="flex items-center justify-between px-4 py-2 border-b border-dark-border">
            <span className="text-sm font-medium text-gray-300">Live Preview</span>
            {previewStatus?.server_url && (
              <a
                href={previewStatus.server_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 hover:underline"
              >
                {previewStatus.server_url}
              </a>
            )}
          </div>

          <div className="flex-1 relative">
            {previewStatus?.server_running && previewStatus.server_url ? (
              <iframe
                ref={iframeRef}
                src={previewStatus.server_url}
                className="w-full h-full border-0"
                title="Flutter Widget Preview"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8">
                <Settings className="w-16 h-16 text-gray-500 mb-4" />
                <h3 className="text-lg font-medium text-gray-300 mb-2">
                  Preview Server Not Running
                </h3>
                <p className="text-sm text-gray-500 max-w-sm mb-4">
                  Start the Flutter Widget Previewer server to see your widgets render in
                  real-time.
                </p>
                <p className="text-xs text-gray-600 mb-4">
                  Project: {previewStatus?.project_path || 'Not initialized'}
                </p>
                <button
                  onClick={handleStartServer}
                  disabled={isStarting}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors disabled:opacity-50"
                >
                  {isStarting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Play className="w-5 h-5" />
                  )}
                  Start Preview Server
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info */}
      {previewStatus && (
        <div className="px-4 py-2 border-t border-dark-border bg-dark-card text-xs text-gray-500">
          <div className="flex items-center justify-between">
            <span>Preview project: {previewStatus.project_path}</span>
            <span>
              Requires Flutter 3.35+ with widget-preview support
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
