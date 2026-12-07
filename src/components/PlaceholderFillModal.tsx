import React, { useState } from 'react';
import { X, Copy, Sparkles } from 'lucide-react';
import { LanguageMode, Template } from '../types';
import { extractPlaceholders, fillPlaceholders, getTemplateBody } from '../utils/templates';

interface PlaceholderFillModalProps {
  template: Template;
  lang: LanguageMode;
  initialValues?: Record<string, string>;
  onCopyFinal: (text: string) => void;
  onClose: () => void;
}

export const PlaceholderFillModal: React.FC<PlaceholderFillModalProps> = ({
  template,
  lang,
  initialValues,
  onCopyFinal,
  onClose,
}) => {
  const rawBody = getTemplateBody(template, lang);
  const keys = extractPlaceholders(rawBody);
  const [values, setValues] = useState<Record<string, string>>(() => initialValues ?? {});

  const preview = fillPlaceholders(rawBody, values);

  // Focus first empty field for fastest entry
  const firstEmptyIdx = keys.findIndex((k) => !(initialValues?.[k]?.trim()));
  const autoFocusIdx = firstEmptyIdx >= 0 ? firstEmptyIdx : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCopyFinal(preview);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#4F46E5]" />
            <h3 className="font-bold text-sm text-slate-900">Quick Fill &amp; Copy</h3>
            <span className="text-xs text-slate-500 truncate max-w-[200px]">
              · {template.title}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {keys.map((key, idx) => (
              <div key={key}>
                <label
                  htmlFor={`fill-${key}`}
                  className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
                >
                  {key.replace(/_/g, ' ')}
                </label>
                <input
                  id={`fill-${key}`}
                  type="text"
                  autoFocus={idx === autoFocusIdx}
                  value={values[key] ?? ''}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder={`Enter ${key}...`}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Live Message Preview
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
              {preview}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onCopyFinal(rawBody)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-2 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Copy Raw (Unfilled)
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-slate-600 px-3 py-2 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Filled Reply (Enter)
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
