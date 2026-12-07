import React from 'react';
import { History, RotateCcw, X, UserCheck } from 'lucide-react';
import { Template, TemplateRevision } from '../types';
import { formatRelativeTime } from '../utils/templates';

interface TemplateHistoryModalProps {
  template: Template;
  onRestore: (revision: TemplateRevision) => Promise<void>;
  onClose: () => void;
}

export const TemplateHistoryModal: React.FC<TemplateHistoryModalProps> = ({
  template,
  onRestore,
  onClose,
}) => {
  const revisions = template.history ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <History className="w-4 h-4 text-[#4F46E5] shrink-0" />
            <h3 className="font-bold text-sm text-slate-900 truncate">
              Edit History · {template.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Current Active Version */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-800">Current Live Version</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <UserCheck className="w-3.5 h-3.5" />
                Last updated by {template.updated_by} · {formatRelativeTime(template.updated_at)}
              </span>
            </div>
            {template.body_hinglish && (
              <div className="text-xs text-slate-800 bg-white rounded-lg p-2.5 border border-emerald-100 whitespace-pre-wrap">
                <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">
                  Hinglish
                </span>
                {template.body_hinglish}
              </div>
            )}
            {template.body_english && (
              <div className="text-xs text-slate-800 bg-white rounded-lg p-2.5 border border-emerald-100 whitespace-pre-wrap">
                <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">
                  English
                </span>
                {template.body_english}
              </div>
            )}
          </div>

          {/* Past Revisions */}
          {revisions.length === 0 ? (
            <div className="text-xs text-slate-500 text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No previous edits recorded yet. Whenever anyone edits this template, old versions will be saved here automatically!
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Previous Versions ({revisions.length})
              </div>
              {revisions.map((rev, idx) => (
                <div
                  key={`${rev.version}-${rev.edited_at}-${idx}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-semibold text-slate-800">
                      v{rev.version} · {rev.title}{' '}
                      {rev.shortcode && (
                        <code className="text-[10px] text-[#4F46E5] bg-indigo-50 px-1.5 py-0.5 rounded ml-1">
                          {rev.shortcode}
                        </code>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">
                        Changed by <strong>{rev.edited_by}</strong> ·{' '}
                        {formatRelativeTime(rev.edited_at)}
                      </span>
                      <button
                        onClick={async () => {
                          await onRestore(rev);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 bg-white hover:bg-indigo-50 border border-slate-300 hover:border-indigo-300 text-slate-700 hover:text-[#4F46E5] font-semibold px-2.5 py-1 rounded-lg cursor-pointer transition"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </div>
                  </div>

                  {rev.body_hinglish && (
                    <div className="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-200/80 whitespace-pre-wrap">
                      <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">
                        Hinglish
                      </span>
                      {rev.body_hinglish}
                    </div>
                  )}
                  {rev.body_english && (
                    <div className="text-xs text-slate-700 bg-white rounded-lg p-2.5 border border-slate-200/80 whitespace-pre-wrap">
                      <span className="font-bold text-[10px] text-slate-400 uppercase block mb-0.5">
                        English
                      </span>
                      {rev.body_english}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
