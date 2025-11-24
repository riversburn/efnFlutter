import { useState, useEffect } from 'react';
import {
  X,
  Play,
  Loader2,
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { useToolStore } from '../stores/toolStore';
import { useAppStore } from '../stores/appStore';
import type { Tool, ParamSchema } from '../types';

interface ParamInputProps {
  name: string;
  schema: ParamSchema;
  value: unknown;
  onChange: (value: unknown) => void;
}

function ParamInput({ name, schema, value, onChange }: ParamInputProps) {
  const renderInput = () => {
    if (schema.enum) {
      return (
        <div className="relative">
          <select
            value={String(value || '')}
            onChange={(e) => onChange(e.target.value)}
            className="input appearance-none pr-10"
          >
            <option value="">Select {name}</option>
            {schema.enum.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
        </div>
      );
    }

    if (schema.type === 'boolean') {
      return (
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className="w-5 h-5 rounded bg-dark-elevated border-dark-border text-blue-500 focus:ring-blue-500 focus:ring-offset-dark-bg"
          />
          <span className="text-sm text-gray-300">Enable {name}</span>
        </label>
      );
    }

    if (schema.type === 'number' || schema.type === 'integer') {
      return (
        <input
          type="number"
          value={String(value || '')}
          onChange={(e) => onChange(Number(e.target.value))}
          placeholder={schema.description || `Enter ${name}`}
          className="input"
        />
      );
    }

    if (schema.type === 'array') {
      const arrayValue = Array.isArray(value) ? value : [];
      return (
        <div className="space-y-2">
          {arrayValue.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={String(item)}
                onChange={(e) => {
                  const newArray = [...arrayValue];
                  newArray[index] = e.target.value;
                  onChange(newArray);
                }}
                className="input flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  const newArray = arrayValue.filter((_, i) => i !== index);
                  onChange(newArray);
                }}
                className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-400" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange([...arrayValue, ''])}
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
          >
            <Plus className="w-4 h-4" />
            Add item
          </button>
        </div>
      );
    }

    // Default to text input
    return (
      <input
        type="text"
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        placeholder={schema.description || `Enter ${name}`}
        className="input"
      />
    );
  };

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
        {name}
        {schema.required && <span className="text-red-400">*</span>}
      </label>
      {renderInput()}
      {schema.description && (
        <p className="text-xs text-gray-500">{schema.description}</p>
      )}
    </div>
  );
}

interface ToolExecutorPanelProps {
  tool: Tool;
}

export function ToolExecutorPanel({ tool }: ToolExecutorPanelProps) {
  const { executeTool, isLoading, lastResult, clearLastResult, error, clearError } =
    useToolStore();
  const { toggleToolExecutor } = useAppStore();
  const [params, setParams] = useState<Record<string, unknown>>({});

  // Reset params when tool changes
  useEffect(() => {
    setParams({});
    clearLastResult();
    clearError();
  }, [tool.name, clearLastResult, clearError]);

  const handleExecute = async () => {
    await executeTool(tool.name, params);
  };

  const updateParam = (name: string, value: unknown) => {
    setParams((prev) => ({ ...prev, [name]: value }));
  };

  const schema = tool.params_schema || {};

  return (
    <div className="h-full flex flex-col bg-dark-card border-l border-dark-border">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-border">
        <div>
          <h3 className="font-semibold text-white">{tool.name}</h3>
          <p className="text-xs text-gray-500">{tool.category}</p>
        </div>
        <button
          onClick={toggleToolExecutor}
          className="p-1.5 hover:bg-dark-elevated rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {/* Description */}
      <div className="px-4 py-3 border-b border-dark-border">
        <p className="text-sm text-gray-300">{tool.description}</p>
        {tool.memvid_collections && tool.memvid_collections.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {tool.memvid_collections.map((col) => (
              <span
                key={col}
                className="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-xs rounded"
              >
                {col}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Parameters */}
      <div className="flex-1 overflow-y-auto p-4">
        <h4 className="text-sm font-medium text-gray-400 mb-3">Parameters</h4>

        {Object.keys(schema).length === 0 ? (
          <p className="text-sm text-gray-500 italic">
            This tool has no parameters
          </p>
        ) : (
          <div className="space-y-4">
            {Object.entries(schema).map(([name, paramSchema]) => (
              <ParamInput
                key={name}
                name={name}
                schema={paramSchema as ParamSchema}
                value={params[name]}
                onChange={(value) => updateParam(name, value)}
              />
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-400">Error</p>
              <p className="text-xs text-red-300">{error}</p>
            </div>
          </div>
        )}

        {/* Success */}
        {lastResult?.success && (
          <div className="mt-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-400">Success</p>
              <p className="text-xs text-green-300">
                Tool executed successfully. View results in the output panel.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Execute Button */}
      <div className="p-4 border-t border-dark-border">
        <button
          onClick={handleExecute}
          disabled={isLoading}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Executing...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Execute Tool
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export function ToolExecutor() {
  const { selectedTool } = useToolStore();
  const { toolExecutorOpen } = useAppStore();

  if (!toolExecutorOpen || !selectedTool) return null;

  return (
    <div className="w-80">
      <ToolExecutorPanel tool={selectedTool} />
    </div>
  );
}
