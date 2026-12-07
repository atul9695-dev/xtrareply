import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Search,
  FolderKanban,
  Upload,
  BarChart3,
  Plus,
  Shield,
  LogOut,
  Minimize2,
  Maximize2,
  Zap,
  Download,
  Megaphone,
} from 'lucide-react';
import { ActiveTab, AgentSession, LanguageMode, SyncMode } from '../types';
import { BrandLogo } from './BrandLogo';

interface HeaderBarProps {
  session: AgentSession;
  activeTab: ActiveTab;
  syncMode: SyncMode;
  activeCount: number;
  archivedCount: number;
  sessionCopies: number;
  canInstallApp: boolean;
  onInstallApp: () => void;
  onTabChange: (tab: ActiveTab) => void;
  onLangChange: (lang: LanguageMode) => void;
  onToggleCompact: () => void;
  onNewTemplate: () => void;
  onOpenNoticeEditor: () => void;
  onOpenAdminUnlock: () => void;
  onLogout: () => void;
}

const SYNC_DOT: Record<SyncMode, { dot: string; label: string }> = {
  'supabase-live': { dot: 'bg-emerald-400', label: 'Live Cloud Sync Active' },
  'supabase-connecting': { dot: 'bg-amber-300 animate-pulse', label: 'Connecting Cloud Sync...' },
  'supabase-error': { dot: 'bg-rose-400', label: 'Local Fallback Mode' },
  local: { dot: 'bg-sky-300', label: 'Instant Local + Tab Sync' },
};

function getAgentRank(copies: number): { emoji: string; label: string } {
  if (copies >= 10) return { emoji: '👑', label: `${copies} Zaps · Legend` };
  if (copies >= 5) return { emoji: '🚀', label: `${copies} Zaps · Ninja` };
  if (copies >= 1) return { emoji: '🔥', label: `${copies} ${copies === 1 ? 'Zap' : 'Zaps'}` };
  return { emoji: '☕', label: 'Warming Up' };
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  session,
  activeTab,
  syncMode,
  activeCount,
  archivedCount,
  sessionCopies,
  canInstallApp,
  onInstallApp,
  onTabChange,
  onLangChange,
  onToggleCompact,
  onNewTemplate,
  onOpenNoticeEditor,
  onOpenAdminUnlock,
  onLogout,
}) => {
  const headerRef = useRef<HTMLElement>(null);
  const zapBadgeRef = useRef<HTMLDivElement>(null);
  const syncInfo = SYNC_DOT[syncMode];
  const initial = session.agentName.trim().charAt(0).toUpperCase() || 'A';
  const rank = getAgentRank(sessionCopies);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const els = headerRef.current?.querySelectorAll('.hdr-animate');
      if (els && els.length > 0) {
        gsap.fromTo(
          els,
          { y: -10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.4,
            stagger: 0.05,
            ease: 'power2.out',
            clearProps: 'opacity,transform',
          }
        );
      }
    }, headerRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (sessionCopies > 0 && zapBadgeRef.current) {
      gsap.fromTo(
        zapBadgeRef.current,
        { scale: 1.25 },
        { scale: 1, duration: 0.4, ease: 'back.out(2)' }
      );
    }
  }, [sessionCopies]);

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'search',
      label: 'Templates',
      shortLabel: 'Search',
      icon: <Search className="w-3.5 h-3.5" />,
      badge: activeCount,
    },
    {
      id: 'categories',
      label: 'Categories',
      shortLabel: 'Groups',
      icon: <FolderKanban className="w-3.5 h-3.5" />,
    },
    {
      id: 'import',
      label: 'Import',
      shortLabel: 'Import',
      icon: <Upload className="w-3.5 h-3.5" />,
    },
    {
      id: 'insights',
      label: 'Insights',
      shortLabel: 'Insights',
      icon: <BarChart3 className="w-3.5 h-3.5" />,
      badge: archivedCount > 0 ? archivedCount : undefined,
    },
  ];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 bg-gradient-to-r from-[#1E1B4B] via-[#312E81] to-[#4338CA] text-white shadow-lg shadow-indigo-950/15"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
        {/* Brand + Live Pulse */}
        <div className="hdr-animate flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => onTabChange('search')}
            className="cursor-pointer text-left"
          >
            <BrandLogo size="sm" variant="dark" />
          </button>

          {!session.compactMode && (
            <div
              ref={zapBadgeRef}
              title={syncInfo.label}
              className={`hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-xs border ${
                syncMode === 'supabase-error'
                  ? 'bg-rose-500/25 border-rose-300/50 text-rose-100'
                  : 'bg-white/10 border-white/15 text-indigo-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${syncInfo.dot}`} />
              <span className="hidden 2xl:inline">{rank.emoji}</span>
              <span>
                {syncMode === 'supabase-live'
                  ? 'Live Sync'
                  : syncMode === 'supabase-error'
                  ? 'Sync Error'
                  : rank.label}
              </span>
            </div>
          )}
        </div>

        {/* Distinct Frosted Navigation Pills */}
        <nav className="hdr-animate flex items-center gap-0.5 bg-white/10 backdrop-blur-xs border border-white/15 p-1 rounded-2xl overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#312E81] shadow-md scale-[1.02]'
                    : 'text-indigo-100 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.icon}
                <span>{session.compactMode ? tab.shortLabel : tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                      active
                        ? 'bg-indigo-100 text-[#312E81]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hdr-animate flex items-center gap-1.5 shrink-0">
          {canInstallApp && (
            <button
              onClick={onInstallApp}
              title="Install XtraReply as a Desktop App"
              className="hidden lg:inline-flex items-center gap-1 bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/40 text-emerald-100 text-[11px] font-semibold px-2.5 py-1.5 rounded-xl transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">Install App</span>
            </button>
          )}

          {session.isAdmin && !session.compactMode && (
            <button
              onClick={onOpenNoticeEditor}
              title="Broadcast Live Team Notice"
              className="hidden sm:inline-flex p-2 rounded-xl bg-white/10 border border-white/15 text-amber-200 hover:bg-white/20 transition cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
            </button>
          )}

          {/* Default Language Switch */}
          <div
            className="hidden md:flex items-center bg-white/10 border border-white/15 rounded-xl p-1 text-[11px] font-semibold"
            title="Default Reply Language"
          >
            <button
              onClick={() => onLangChange('hinglish')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                session.preferredLang === 'hinglish'
                  ? 'bg-white text-[#312E81] shadow-xs'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              Hinglish
            </button>
            <button
              onClick={() => onLangChange('english')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                session.preferredLang === 'english'
                  ? 'bg-white text-[#312E81] shadow-xs'
                  : 'text-indigo-100 hover:text-white'
              }`}
            >
              English
            </button>
          </div>

          {/* Compact Mode */}
          <button
            onClick={onToggleCompact}
            title={session.compactMode ? 'Full Dashboard View' : 'Compact Side-by-Side Mode'}
            className={`hidden sm:inline-flex p-2 rounded-xl border text-xs transition cursor-pointer ${
              session.compactMode
                ? 'bg-amber-300 border-amber-200 text-slate-950'
                : 'bg-white/10 border-white/15 text-indigo-100 hover:text-white hover:bg-white/20'
            }`}
          >
            {session.compactMode ? (
              <Maximize2 className="w-4 h-4" />
            ) : (
              <Minimize2 className="w-4 h-4" />
            )}
          </button>

          {/* Energetic New Reply CTA */}
          <button
            onClick={onNewTemplate}
            className="inline-flex items-center gap-1.5 bg-amber-300 hover:bg-amber-200 active:scale-95 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-md shadow-black/15 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">New Reply</span>
          </button>

          {/* Agent Chip & Logout */}
          <div className="flex items-center gap-1 pl-1.5 border-l border-white/15">
            <button
              onClick={session.isAdmin ? undefined : onOpenAdminUnlock}
              title={
                session.isAdmin
                  ? `${session.agentName} (Team Lead Admin)`
                  : `${session.agentName} — Click to unlock Admin PIN`
              }
              className={`inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border text-xs font-semibold transition ${
                session.isAdmin
                  ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                  : 'bg-white/10 border-white/15 text-white hover:bg-white/20 cursor-pointer'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  session.isAdmin
                    ? 'bg-amber-300 text-slate-950'
                    : 'bg-indigo-400/40 text-white border border-white/30'
                }`}
              >
                {initial}
              </span>
              <span className="hidden sm:inline max-w-[85px] truncate">
                {session.agentName}
              </span>
              {session.isAdmin ? (
                <Shield className="w-3 h-3 text-amber-300" />
              ) : (
                <Zap className="w-3 h-3 text-amber-300 hidden sm:inline" />
              )}
            </button>

            <button
              onClick={onLogout}
              title="Switch Agent / Sign Out"
              className="p-2 rounded-xl text-indigo-200 hover:text-white hover:bg-rose-500/80 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Accent Border Bottom */}
      <div className="h-[3px] w-full bg-gradient-to-r from-amber-300 via-pink-400 to-sky-300 opacity-90" />
    </header>
  );
};
