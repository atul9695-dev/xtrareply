import React from 'react';
import { Copy, X, ArrowUp, ArrowDown, Layers } from 'lucide-react';
import { LanguageMode, Template } from '../types';
import { getTemplateBody } from '../utils/templates';

export interface QueuedItem {
  template: Template;
  lang: LanguageMode;
}

interface ReplyQueueBarProps {
  items: QueuedItem[];
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onCopyCombined: (combinedText: string) => void;
}

export const ReplyQueueBar: React.FC<ReplyQueueBarProps> = ({
  items,
  onMove,
  onRemove,
  onClear,
  onCopyCombined,
}) => {
  if (items.length === 0) return null;

  const combined = items
    .map((item) => getTemplateBody(item.template, item.lang))
    .join('\n\n');

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Layers className="w-4 h-4 text-violet-400" />
          <span>Multi-Reply Combiner ({items.length} selected)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onClear}
            className="text-[11px] text-slate-300 hover:text-white px-2 py-1 rounded hover:bg-slate-800 cursor-pointer"
          >
            Clear
          </button>
          <button
            onClick={() => onCopyCombined(combined)}
            className="inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer transition"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Combined Reply
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
        {items.map((item, idx) => (
          <div
            key={item.template.id}
            className="inline-flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px]"
          >
            <span className="text-violet-300 font-semibold">{idx + 1}.</span>
            <span className="truncate max-w-[160px]">{item.template.title}</span>
            <button
              onClick={() => onMove(idx, -1)}
              disabled={idx === 0}
              className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
              title="Move up"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              onClick={() => onMove(idx, 1)}
              disabled={idx === items.length - 1}
              className="p-0.5 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
              title="Move down"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              onClick={() => onRemove(item.template.id)}
              className="p-0.5 text-slate-400 hover:text-rose-400 cursor-pointer"
              title="Remove"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
