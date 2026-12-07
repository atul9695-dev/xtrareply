import React, { useState } from 'react';
import {
  TrendingUp,
  SearchX,
  Trash2,
  RotateCcw,
  Plus,
  Cloud,
  CheckCircle2,
  RefreshCw,
  Megaphone,
  Download,
} from 'lucide-react';
import { SearchMiss, SyncMode, TeamNotice, Template } from '../types';
import { formatRelativeTime } from '../utils/templates';
import {
  getSupabaseConfig,
  saveRuntimeSupabaseConfig,
} from '../services/supabaseClient';

interface InsightsSyncTabProps {
  templates: Template[];
  searchMisses: SearchMiss[];
  teamNotice: TeamNotice | null;
  syncMode: SyncMode;
  syncError?: string;
  isAdmin: boolean;
  canInstallApp: boolean;
  onInstallApp: () => void;
  onCreateFromMiss: (query: string, missId: string) => void;
  onResolveMiss: (missId: string) => Promise<void>;
  onRestoreTemplate: (id: string) => Promise<void>;
  onPermanentDelete: (id: string) => Promise<void>;
  onSaveNotice: (
    message: string,
    tone: TeamNotice['tone'],
    active: boolean
  ) => Promise<void>;
  onReconnectSync: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

export const InsightsSyncTab: React.FC<InsightsSyncTabProps> = ({
  templates,
  searchMisses,
  teamNotice,
  syncMode,
  syncError,
  isAdmin,
  canInstallApp,
  onInstallApp,
  onCreateFromMiss,
  onResolveMiss,
  onRestoreTemplate,
  onPermanentDelete,
  onSaveNotice,
  onReconnectSync,
  onNotify,
}) => {
  const currentCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(currentCfg.url);
  const [sbKey, setSbKey] = useState(currentCfg.anonKey);
  const [savingCfg, setSavingCfg] = useState(false);

  const [noticeMsg, setNoticeMsg] = useState(teamNotice?.message ?? '');
  const [noticeTone, setNoticeTone] = useState<TeamNotice['tone']>(
    teamNotice?.tone ?? 'warning'
  );
  const [savingNotice, setSavingNotice] = useState(false);

  const topCopied = [...templates]
    .filter((t) => t.status === 'active')
    .sort((a, b) => b.usage_count - a.usage_count)
    .slice(0, 6);

  const openMisses = searchMisses.filter((m) => !m.resolved);
  const archived = templates.filter((t) => t.status === 'archived');

  const handleSaveSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      saveRuntimeSupabaseConfig(sbUrl, sbKey);
      await onReconnectSync();
      onNotify('Cloud sync settings updated.', 'success');
    } finally {
      setSavingCfg(false);
    }
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeMsg.trim()) return;
    setSavingNotice(true);
    try {
      await onSaveNotice(noticeMsg, noticeTone, true);
      onNotify('Live Team Notice published for all agents!', 'success');
    } finally {
      setSavingNotice(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Team Notice Broadcast Card (Team Lead Admin Only) */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#4F46E5]" />
              <h2 className="font-bold text-sm text-slate-900">
                Live Team Notice / Alert Strip (Team Lead → All Agents)
              </h2>
            </div>
            {teamNotice?.active && (
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Active Now
              </span>
            )}
          </div>

          <form onSubmit={handlePublishNotice} className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Notice tone"
              value={noticeTone}
              onChange={(e) => setNoticeTone(e.target.value as TeamNotice['tone'])}
              className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="warning">Warning (Amber)</option>
              <option value="info">Announcement (Indigo)</option>
              <option value="promo">Sale / Coupon (Green)</option>
            </select>
            <input
              type="text"
              value={noticeMsg}
              onChange={(e) => setNoticeMsg(e.target.value)}
              placeholder="e.g., NCR courier pickup delayed today — use /delay for affected orders"
              className="flex-1 min-w-[240px] px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={savingNotice || !noticeMsg.trim()}
              className="bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              {savingNotice ? 'Publishing...' : 'Publish Alert'}
            </button>
            {teamNotice?.active && (
              <button
                type="button"
                disabled={savingNotice}
                onClick={async () => {
                  setSavingNotice(true);
                  try {
                    await onSaveNotice('', noticeTone, false);
                    setNoticeMsg('');
                    onNotify('Team Notice cleared.', 'info');
                  } finally {
                    setSavingNotice(false);
                  }
                }}
                className="text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Copied Leaderboard */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-[#4F46E5]" />
            <h2 className="font-bold text-sm text-slate-900">Most Copied Templates</h2>
          </div>
          <div className="space-y-2">
            {topCopied.map((tpl, i) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-[#4F46E5] w-4">{i + 1}.</span>
                  <span className="font-medium text-slate-800 truncate">{tpl.title}</span>
                  {tpl.shortcode && (
                    <code className="text-[10px] text-[#4F46E5] bg-indigo-50 px-1.5 py-0.5 rounded">
                      {tpl.shortcode}
                    </code>
                  )}
                </div>
                <span className="font-semibold text-slate-600 shrink-0">
                  {tpl.usage_count} copies
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Missed Searches */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <SearchX className="w-4 h-4 text-amber-600" />
              <h2 className="font-bold text-sm text-slate-900">
                Missed Searches ({openMisses.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">0-result queries</span>
          </div>

          {openMisses.length === 0 ? (
            <div className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No missed searches logged yet. When agents search something with 0 matches, it appears here!
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {openMisses.map((miss) => (
                <div
                  key={miss.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/60 border border-amber-200/80 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      "{miss.query}"
                    </div>
                    <div className="text-[11px] text-slate-500">
                      by {miss.searched_by} · {formatRelativeTime(miss.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onCreateFromMiss(miss.query, miss.id)}
                      className="inline-flex items-center gap-1 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Create Reply
                    </button>
                    <button
                      onClick={() => onResolveMiss(miss.id)}
                      title="Dismiss"
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Trash / Archived Templates */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-rose-600" />
            <h2 className="font-bold text-sm text-slate-900">
              Trash / Deleted Templates ({archived.length})
            </h2>
          </div>
        </div>

        {archived.length === 0 ? (
          <p className="text-xs text-slate-500">Trash is empty.</p>
        ) : (
          <div className="space-y-2">
            {archived.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-800">{tpl.title}</div>
                  <div className="text-[11px] text-slate-500">
                    Archived by {tpl.updated_by} · {formatRelativeTime(tpl.updated_at)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onRestoreTemplate(tpl.id)}
                    className="inline-flex items-center gap-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Restore
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => onPermanentDelete(tpl.id)}
                      className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete Forever
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desktop App Card (Clean Agent View vs Admin Cloud Sync Settings) */}
      {isAdmin ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#4F46E5]" />
              <h2 className="font-bold text-base text-slate-900">
                Desktop App &amp; Team Cloud Sync (Admin)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {canInstallApp && (
                <button
                  onClick={onInstallApp}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install Desktop App
                </button>
              )}
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  syncMode === 'supabase-live'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                {syncMode === 'supabase-live' ? 'Connected Live' : 'Local + Multi-Tab Mode'}
              </span>
            </div>
          </div>

          {syncError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {syncError}
            </div>
          )}

          {currentCfg.source === 'env' && syncMode === 'supabase-live' ? (
            <p className="text-xs text-slate-600">
              Real-time team sync is connected and active across all agents&apos; devices.
            </p>
          ) : (
            <>
              <p className="text-xs text-slate-600 leading-relaxed">
                Run <code className="bg-slate-100 px-1 rounded">supabase/schema.sql</code> in Supabase and set{' '}
                <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_URL</code> &amp;{' '}
                <code className="bg-slate-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code>, or configure keys below.
              </p>

              <form onSubmit={handleSaveSupabase} className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                <input
                  type="url"
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  disabled={currentCfg.source === 'env'}
                  placeholder="https://your-project.supabase.co"
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="password"
                  value={sbKey}
                  onChange={(e) => setSbKey(e.target.value)}
                  disabled={currentCfg.source === 'env'}
                  placeholder="Supabase anon public key"
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={savingCfg || currentCfg.source === 'env'}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${savingCfg ? 'animate-spin' : ''}`} />
                  {currentCfg.source === 'env'
                    ? 'Configured via Env Vars'
                    : 'Save & Connect Live Sync'}
                </button>
              </form>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-[#4F46E5]" />
              <h2 className="font-bold text-sm text-slate-900">
                XtraReply Desktop App
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              Pin XtraReply on your desktop or taskbar for fast 1-click access during chats.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canInstallApp && (
              <button
                onClick={onInstallApp}
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Install Desktop App
              </button>
            )}
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                syncMode === 'supabase-live'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {syncMode === 'supabase-live' ? 'Live Team Sync Active' : 'Local Mode'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
