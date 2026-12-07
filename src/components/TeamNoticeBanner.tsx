import React, { useState } from 'react';
import { Megaphone, AlertTriangle, Sparkles, X, Pencil, Trash2 } from 'lucide-react';
import { TeamNotice } from '../types';
import { formatRelativeTime } from '../utils/templates';

interface TeamNoticeBannerProps {
  notice: TeamNotice | null;
  isAdmin: boolean;
  dismissedAt: string | null;
  onDismiss: (updatedAt: string) => void;
  onSaveNotice: (
    message: string,
    tone: TeamNotice['tone'],
    active: boolean
  ) => Promise<void>;
}

const TONE_STYLES: Record<
  TeamNotice['tone'],
  { wrap: string; icon: React.ReactNode; badge: string }
> = {
  info: {
    wrap: 'bg-indigo-50 border-indigo-200 text-indigo-950',
    icon: <Megaphone className="w-4 h-4 text-[#4F46E5] shrink-0" />,
    badge: 'bg-indigo-100 text-[#4F46E5]',
  },
  warning: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-950',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />,
    badge: 'bg-amber-200/70 text-amber-900',
  },
  promo: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    icon: <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />,
    badge: 'bg-emerald-100 text-emerald-800',
  },
};

export const TeamNoticeBanner: React.FC<TeamNoticeBannerProps> = ({
  notice,
  isAdmin,
  dismissedAt,
  onDismiss,
  onSaveNotice,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftMsg, setDraftMsg] = useState(notice?.message ?? '');
  const [draftTone, setDraftTone] = useState<TeamNotice['tone']>(notice?.tone ?? 'warning');
  const [saving, setSaving] = useState(false);

  const isVisible = Boolean(
    notice?.active && notice.message.trim() && dismissedAt !== notice.updated_at
  );

  const openEditor = () => {
    setDraftMsg(notice?.message ?? '');
    setDraftTone(notice?.tone ?? 'warning');
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMsg.trim()) return;
    setSaving(true);
    try {
      await onSaveNotice(draftMsg, draftTone, true);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    try {
      await onSaveNotice('', draftTone, false);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (!isVisible && !editing) {
    return null;
  }

  const style = TONE_STYLES[notice?.tone ?? 'info'];

  return (
    <>
      {isVisible && notice && (
        <div className={`border-b ${style.wrap}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {style.icon}
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${style.badge}`}>
                Team Alert
              </span>
              <p className="font-semibold truncate sm:whitespace-normal">
                {notice.message}
              </p>
              <span className="hidden md:inline text-[11px] opacity-65 shrink-0">
                — {notice.updated_by} · {formatRelativeTime(notice.updated_at)}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && (
                <button
                  onClick={openEditor}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-black/5 font-semibold cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
              <button
                onClick={() => onDismiss(notice.updated_at)}
                title="Dismiss notice"
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#4F46E5]" />
                <h3 className="font-bold text-sm text-slate-900">
                  Broadcast Live Team Notice
                </h3>
              </div>
              <button
                onClick={() => setEditing(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="team-notice-tone"
                  className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
                >
                  Alert Style
                </label>
                <select
                  id="team-notice-tone"
                  value={draftTone}
                  onChange={(e) => setDraftTone(e.target.value as TeamNotice['tone'])}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="warning">Warning / Courier Delay Alert (Amber)</option>
                  <option value="info">General Team Announcement (Indigo)</option>
                  <option value="promo">Sale / Coupon Update (Green)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="team-notice-message"
                  className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-1"
                >
                  Notice Message (Visible to all agents)
                </label>
                <textarea
                  id="team-notice-message"
                  rows={3}
                  autoFocus
                  value={draftMsg}
                  onChange={(e) => setDraftMsg(e.target.value)}
                  placeholder="e.g., NCR Delhivery pickup delayed today — please use /delay for affected orders."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {notice?.active ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Turn Off Notice
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-xs font-medium text-slate-600 px-3 py-2 rounded-xl hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !draftMsg.trim()}
                    className="bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    {saving ? 'Publishing...' : 'Publish Live Notice'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
