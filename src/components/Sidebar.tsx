import { useState } from 'react';
import {
  Search,
  Code2,
  Layers,
  Palette,
  Rocket,
  Brush,
  Gauge,
  Eye,
  Database,
  GitBranch,
  FolderSearch,
  LayoutGrid,
  TestTube,
  SwatchBook,
  Package,
  Sparkles,
  ChevronRight,
  Star,
} from 'lucide-react';
import { useToolStore, useFilteredTools } from '../stores/toolStore';
import { useAppStore } from '../stores/appStore';
import type { Tool } from '../types';
import clsx from 'clsx';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  'Code Generation': Code2,
  'Widget Tracking': Layers,
  'Visual Editor': Palette,
  'Deployment': Rocket,
  'Visual Design': Brush,
  'Performance': Gauge,
  'Accessibility': Eye,
  'API & Data': Database,
  'State Management': GitBranch,
  'Project Analysis': FolderSearch,
  'UI Components': LayoutGrid,
  'Testing': TestTube,
  'Design System': SwatchBook,
  'Package Discovery': Package,
  'Feature Generation': Sparkles,
};

const CATEGORY_COLORS: Record<string, string> = {
  'Code Generation': 'text-blue-400',
  'Widget Tracking': 'text-purple-400',
  'Visual Editor': 'text-pink-400',
  'Deployment': 'text-orange-400',
  'Visual Design': 'text-rose-400',
  'Performance': 'text-yellow-400',
  'Accessibility': 'text-green-400',
  'API & Data': 'text-cyan-400',
  'State Management': 'text-indigo-400',
  'Project Analysis': 'text-amber-400',
  'UI Components': 'text-teal-400',
  'Testing': 'text-lime-400',
  'Design System': 'text-fuchsia-400',
  'Package Discovery': 'text-sky-400',
  'Feature Generation': 'text-violet-400',
};

interface ToolItemProps {
  tool: Tool;
  isSelected: boolean;
  onClick: () => void;
}

function ToolItem({ tool, isSelected, onClick }: ToolItemProps) {
  const Icon = CATEGORY_ICONS[tool.category] || Code2;
  const colorClass = CATEGORY_COLORS[tool.category] || 'text-gray-400';

  return (
    <button
      onClick={onClick}
      className={clsx(
        'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all',
        isSelected
          ? 'bg-blue-500/20 border border-blue-500/30'
          : 'hover:bg-dark-elevated'
      )}
    >
      <Icon className={clsx('w-4 h-4 flex-shrink-0', colorClass)} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-200 truncate">{tool.name}</p>
        <p className="text-xs text-gray-500 truncate">{tool.description}</p>
      </div>
    </button>
  );
}

export function Sidebar() {
  const { sidebarOpen } = useAppStore();
  const {
    categories,
    selectedTool,
    selectedCategory,
    searchQuery,
    selectTool,
    setCategory,
    setSearchQuery,
  } = useToolStore();
  const filteredTools = useFilteredTools();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(categories)
  );

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  // Group tools by category
  const toolsByCategory = filteredTools.reduce(
    (acc, tool) => {
      if (!acc[tool.category]) {
        acc[tool.category] = [];
      }
      acc[tool.category].push(tool);
      return acc;
    },
    {} as Record<string, Tool[]>
  );

  if (!sidebarOpen) return null;

  return (
    <aside className="w-72 bg-dark-card border-r border-dark-border flex flex-col">
      {/* Search */}
      <div className="p-3 border-b border-dark-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search tools..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10 text-sm"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="p-3 border-b border-dark-border">
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setCategory(null)}
            className={clsx(
              'px-2 py-1 text-xs rounded-md transition-colors',
              !selectedCategory
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-dark-elevated text-gray-400 hover:text-gray-200'
            )}
          >
            All
          </button>
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat === selectedCategory ? null : cat)}
              className={clsx(
                'px-2 py-1 text-xs rounded-md transition-colors truncate max-w-[100px]',
                cat === selectedCategory
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'bg-dark-elevated text-gray-400 hover:text-gray-200'
              )}
              title={cat}
            >
              {cat.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Tools List */}
      <div className="flex-1 overflow-y-auto p-2">
        {Object.entries(toolsByCategory).map(([category, tools]) => {
          const Icon = CATEGORY_ICONS[category] || Code2;
          const colorClass = CATEGORY_COLORS[category] || 'text-gray-400';
          const isExpanded = expandedCategories.has(category);

          return (
            <div key={category} className="mb-2">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center gap-2 px-2 py-1.5 text-sm font-medium text-gray-300 hover:bg-dark-elevated rounded-lg transition-colors"
              >
                <ChevronRight
                  className={clsx(
                    'w-4 h-4 transition-transform',
                    isExpanded && 'rotate-90'
                  )}
                />
                <Icon className={clsx('w-4 h-4', colorClass)} />
                <span className="flex-1 text-left">{category}</span>
                <span className="text-xs text-gray-500">{tools.length}</span>
              </button>

              {isExpanded && (
                <div className="ml-4 mt-1 space-y-1">
                  {tools.map((tool) => (
                    <ToolItem
                      key={tool.name}
                      tool={tool}
                      isSelected={selectedTool?.name === tool.name}
                      onClick={() => selectTool(tool)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {filteredTools.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Star className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No tools found</p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="p-3 border-t border-dark-border">
        <p className="text-xs text-gray-500 text-center">
          {filteredTools.length} of {useToolStore.getState().tools.length} tools
        </p>
      </div>
    </aside>
  );
}
