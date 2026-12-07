import React, { useMemo, useState } from 'react';
import { X, Save, Zap, Sparkles } from 'lucide-react';
import { Category, Template } from '../types';
import { normalizeShortcode } from '../utils/templates';
import { suggestIntentTags } from '../utils/intentSearch';

interface TemplateEditorModalProps {
  categories: Category[];
  initialTemplate?: Template | null;
  prefillTitle?: string;
  agentName: string;
  isAdmin: boolean;
  onSave: (payload: {
    id?: string;
    title: string;
    shortcode: string;
    category_id: string;
    body_hinglish: string;
    body_english: string;
    tags: string[];
    is_pinned: boolean;
    is_verified: boolean;
  }) => Promise<void>;
  onClose: () => void;
}

export const TemplateEditorModal: React.FC<TemplateEditorModalProps> = ({
  categories,
  initialTemplate,
  prefillTitle,
  agentName,
  isAdmin,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(initialTemplate?.title ?? prefillTitle ?? '');
  const [shortcode, setShortcode] = useState(initialTemplate?.shortcode ?? '');
  const [categoryId, setCategoryId] = useState(
    initialTemplate?.category_id ?? categories[0]?.id ?? 'cat-general'
  );
  const [bodyHinglish, setBodyHinglish] = useState(initialTemplate?.body_hinglish ?? '');
  const [bodyEnglish, setBodyEnglish] = useState(initialTemplate?.body_english ?? '');
  const [tagsRaw, setTagsRaw] = useState(initialTemplate?.tags.join(', ') ?? '');
  const [isPinned, setIsPinned] = useState(initialTemplate?.is_pinned ?? false);
  const [isVerified, setIsVerified] = useState(initialTemplate?.is_verified ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const suggestedTags = useMemo(
    () => suggestIntentTags(title, bodyHinglish, bodyEnglish),
    [title, bodyHinglish, bodyEnglish]
  );

  const addSuggestedTag = (tag: string) => {
    const existing = tagsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (existing.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    setTagsRaw(existing.length > 0 ? `${existing.join(', ')}, ${tag}` : tag);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a template title.');
      return;
    }
    if (!bodyHinglish.trim() && !bodyEnglish.trim()) {
      setError('Please enter at least one reply message (Hinglish or English).');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await onSave({
        id: initialTemplate?.id,
        title: title.trim(),
        shortcode: normalizeShortcode(shortcode),
        category_id: categoryId,
        body_hinglish: bodyHinglish.trim(),
        body_english: bodyEnglish.trim(),
        tags,
        is_pinned: isPinned,
        is_verified: isAdmin ? isVerified : initialTemplate?.is_verified ?? false,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="font-bold text-sm text-slate-900">
              {initialTemplate ? 'Edit Template' : 'Add New Live Template'}
            </h2>
            <span className="text-[11px] bg-indigo-50 text-[#4F46E5] font-medium px-2 py-0.5 rounded-full">
              {initialTemplate
                ? `Editing as ${agentName} (saved to history)`
                : `Goes live immediately · Added by: ${agentName}`}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3 py-2 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="editor-title"
                className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
              >
                Template Title *
              </label>
              <input
                id="editor-title"
                type="text"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Prepaid Refund Initiated SLA"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="editor-shortcode"
                className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
              >
                Shortcode (Optional)
              </label>
              <input
                id="editor-shortcode"
                type="text"
                value={shortcode}
                onChange={(e) => setShortcode(e.target.value)}
                placeholder="/refund"
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="editor-category"
                className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
              >
                Category
              </label>
              <select
                id="editor-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="editor-tags"
                className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
              >
                Intent Tags (comma separated)
              </label>
              <input
                id="editor-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="UPI, Prepaid, 3-5 days"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {suggestedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <Sparkles className="w-3 h-3 text-violet-500" />
                Suggested intent tags:
              </span>
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addSuggestedTag(tag)}
                  className="px-2 py-0.5 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 font-semibold cursor-pointer"
                >
                  + {tag}
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="editor-hinglish"
                className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide"
              >
                Hinglish Message
              </label>
              <span className="text-[11px] text-slate-400">
                Supports <code className="text-violet-600">{`{Name}`}</code>,{' '}
                <code className="text-violet-600">{`{Order_ID}`}</code>,{' '}
                <code className="text-violet-600">{`{Amount}`}</code>,{' '}
                <code className="text-violet-600">{`{Agent_Name}`}</code>
              </span>
            </div>
            <textarea
              id="editor-hinglish"
              rows={3}
              value={bodyHinglish}
              onChange={(e) => setBodyHinglish(e.target.value)}
              placeholder="Hi {Name}, aapka Order #{Order_ID}..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="editor-english"
              className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
            >
              Clean English Version (Optional)
            </label>
            <textarea
              id="editor-english"
              rows={3}
              value={bodyEnglish}
              onChange={(e) => setBodyEnglish(e.target.value)}
              placeholder="Hi {Name}, your Order #{Order_ID}..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Team Pin to Top Quick Bar
            </label>

            {isAdmin && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Mark as Verified Official Reply
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-slate-600 px-3.5 py-2 rounded-xl hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Publishing...' : initialTemplate ? 'Update Template' : 'Publish Live'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
