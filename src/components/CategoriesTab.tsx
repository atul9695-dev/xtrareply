import React, { useState } from 'react';
import { FolderPlus, Trash2, ArrowRight } from 'lucide-react';
import { Category, Template } from '../types';
import { CATEGORY_COLOR_MAP } from '../utils/templates';

interface CategoriesTabProps {
  categories: Category[];
  templates: Template[];
  isAdmin: boolean;
  onAddCategory: (name: string, color: Category['color']) => Promise<void>;
  onDeleteCategory: (id: string, fallbackId: string) => Promise<void>;
  onJumpToCategory: (categoryId: string) => void;
}

const COLOR_OPTIONS: Category['color'][] = [
  'indigo',
  'sky',
  'emerald',
  'amber',
  'rose',
  'violet',
  'teal',
  'slate',
];

export const CategoriesTab: React.FC<CategoriesTabProps> = ({
  categories,
  templates,
  isAdmin,
  onAddCategory,
  onDeleteCategory,
  onJumpToCategory,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState<Category['color']>('indigo');
  const [busy, setBusy] = useState(false);

  const activeTemplates = templates.filter((t) => t.status === 'active');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await onAddCategory(name.trim(), color);
      setName('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
        <h2 className="font-bold text-base text-slate-900 mb-1">Smart Categories</h2>
        <p className="text-xs text-slate-500 mb-4">
          Click any category to filter templates immediately, or create a new team category.
        </p>

        <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name (e.g., Warranty & Replacement)"
            className="flex-1 min-w-[220px] px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={color}
            onChange={(e) => setColor(e.target.value as Category['color'])}
            className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {COLOR_OPTIONS.map((c) => (
              <option key={c} value={c}>
                Color: {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Add Category
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((cat) => {
          const count = activeTemplates.filter((t) => t.category_id === cat.id).length;
          const style = CATEGORY_COLOR_MAP[cat.color] ?? CATEGORY_COLOR_MAP.slate;
          const fallback = categories.find((c) => c.id !== cat.id)?.id;

          return (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3 hover:border-slate-300 transition shadow-2xs"
            >
              <button
                onClick={() => onJumpToCategory(cat.id)}
                className="flex-1 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                  <span className="font-semibold text-sm text-slate-900 group-hover:text-indigo-700 transition">
                    {cat.name}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <span>{count} templates</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-indigo-600" />
                </div>
              </button>

              {isAdmin && fallback && (
                <button
                  onClick={() => onDeleteCategory(cat.id, fallback)}
                  title="Delete category (moves templates safely to first remaining category)"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
