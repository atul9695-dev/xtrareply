import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  Search,
  Pin,
  Star,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  Copy,
  Check,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  ActiveTab,
  AgentSession,
  Category,
  CustomerContext,
  LanguageMode,
  Template,
  ToastItem,
} from './types';
import { vaultStore, VaultState } from './services/vaultStore';
import {
  buildAutoContextValues,
  copyToClipboard,
  extractPlaceholders,
  fillPlaceholders,
  getTemplateBody,
} from './utils/templates';
import { evaluateTemplateMatch } from './utils/intentSearch';
import { WorkspaceGate } from './components/WorkspaceGate';
import { HeaderBar } from './components/HeaderBar';
import { TeamNoticeBanner } from './components/TeamNoticeBanner';
import { CustomerContextBar } from './components/CustomerContextBar';
import { TemplateCard } from './components/TemplateCard';
import { PlaceholderFillModal } from './components/PlaceholderFillModal';
import { TemplateEditorModal } from './components/TemplateEditorModal';
import { TemplateHistoryModal } from './components/TemplateHistoryModal';
import { AdminPinModal } from './components/AdminPinModal';
import { QueuedItem, ReplyQueueBar } from './components/ReplyQueueBar';
import { CategoriesTab } from './components/CategoriesTab';
import { ImportExportTab } from './components/ImportExportTab';
import { InsightsSyncTab } from './components/InsightsSyncTab';

const SESSION_KEY = 'xtrareply_session_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const COPY_QUIPS = [
  (t: string) => `⚡ Zapped "${t}" to clipboard!`,
  (t: string) => `😎 Smooth! "${t}" ready to paste!`,
  (t: string) => `🚀 Fast fingers! "${t}" copied!`,
];

function loadSavedSession(): AgentSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AgentSession) : null;
  } catch {
    return null;
  }
}

function favStorageKey(agentName: string): string {
  return `xtrareply_favs_${agentName.trim().toLowerCase()}`;
}

function loadAgentFavorites(agentName: string): string[] {
  try {
    const raw = localStorage.getItem(favStorageKey(agentName));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [session, setSession] = useState<AgentSession | null>(loadSavedSession);
  const [vault, setVault] = useState<VaultState>({
    categories: [],
    templates: [],
    searchMisses: [],
    teamNotice: null,
    syncMode: 'local',
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [quickStripMode, setQuickStripMode] = useState<'pinned' | 'favorites'>('pinned');
  const [sortBy, setSortBy] = useState<'usage' | 'newest' | 'alpha'>('usage');
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [keyboardIdx, setKeyboardIdx] = useState(0);
  const [justCopiedId, setJustCopiedId] = useState<string | null>(null);
  const [sessionCopies, setSessionCopies] = useState(0);

  // Feature states
  const [customerCtx, setCustomerCtx] = useState<CustomerContext>({
    name: '',
    orderId: '',
    amount: '',
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    session ? loadAgentFavorites(session.agentName) : []
  );
  const [dismissedNoticeAt, setDismissedNoticeAt] = useState<string | null>(null);
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  // Modals & Queue
  const [fillTarget, setFillTarget] = useState<{
    template: Template;
    lang: LanguageMode;
  } | null>(null);
  const [editorTarget, setEditorTarget] = useState<{
    template?: Template | null;
    prefillTitle?: string;
    missId?: string;
  } | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Template | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [openNoticePromptTick, setOpenNoticePromptTick] = useState(0);
  const [replyQueue, setReplyQueue] = useState<QueuedItem[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const hasAnimatedCards = useRef(false);

  useEffect(() => {
    const unsub = vaultStore.subscribe(setVault);
    void vaultStore.init();
    return unsub;
  }, []);

  // PWA install prompt listener
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Sync personal favorites when switching agent
  useEffect(() => {
    if (session) {
      setFavoriteIds(loadAgentFavorites(session.agentName));
    } else {
      setFavoriteIds([]);
    }
  }, [session?.agentName]);

  // GSAP entrance animation on login / tab switch
  useEffect(() => {
    if (!session || !mainRef.current) return;
    const ctx = gsap.context(() => {
      if (activeTab === 'search' && !hasAnimatedCards.current) {
        const heroes = mainRef.current?.querySelectorAll('.hero-anim');
        const cards = mainRef.current?.querySelectorAll('.tpl-card-anim');
        if (heroes && heroes.length > 0) {
          gsap.fromTo(
            heroes,
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.4,
              ease: 'power2.out',
              clearProps: 'opacity,transform',
            }
          );
        }
        if (cards && cards.length > 0) {
          hasAnimatedCards.current = true;
          gsap.fromTo(
            cards,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.35,
              stagger: 0.03,
              ease: 'power2.out',
              clearProps: 'opacity,transform',
            }
          );
        }
      } else if (mainRef.current) {
        gsap.fromTo(
          mainRef.current,
          { opacity: 0.6, y: 6 },
          { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'opacity,transform' }
        );
      }
    }, mainRef);
    return () => ctx.revert();
  }, [session, activeTab, vault.templates.length]);

  const notify = (
    message: string,
    type: ToastItem['type'] = 'info',
    undoAction?: () => void
  ) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type, undoAction }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, undoAction ? 5000 : 2600);
  };

  const updateSession = (next: AgentSession | null) => {
    setSession(next);
    if (!next) {
      hasAnimatedCards.current = false;
      setSessionCopies(0);
    }
    if (next) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  };

  const toggleFavorite = (templateId: string) => {
    if (!session) return;
    setFavoriteIds((prev) => {
      const exists = prev.includes(templateId);
      const next = exists
        ? prev.filter((id) => id !== templateId)
        : [templateId, ...prev];
      localStorage.setItem(favStorageKey(session.agentName), JSON.stringify(next));
      notify(
        exists ? 'Removed from My Favorites' : '⭐ Added to My Favorites!',
        'info'
      );
      return next;
    });
  };

  const autoContextValues = useMemo(
    () => buildAutoContextValues(customerCtx, session?.agentName ?? ''),
    [customerCtx, session?.agentName]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of vault.categories) map.set(c.id, c);
    return map;
  }, [vault.categories]);

  const activeTemplates = useMemo(
    () => vault.templates.filter((t) => t.status === 'active'),
    [vault.templates]
  );

  const archivedCount = vault.templates.length - activeTemplates.length;

  const pinnedTemplates = useMemo(
    () =>
      activeTemplates
        .filter((t) => t.is_pinned)
        .sort((a, b) => b.usage_count - a.usage_count)
        .slice(0, 8),
    [activeTemplates]
  );

  const favoriteTemplates = useMemo(
    () => activeTemplates.filter((t) => favoriteIds.includes(t.id)),
    [activeTemplates, favoriteIds]
  );

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim();
    const matches: Array<{ template: Template; score: number; intentReason?: string }> = [];

    for (const t of activeTemplates) {
      if (selectedCategoryId !== 'all' && t.category_id !== selectedCategoryId) {
        continue;
      }
      if (onlyVerified && !t.is_verified) continue;
      if (onlyFavorites && !favoriteIds.includes(t.id)) continue;

      const catName = categoryMap.get(t.category_id)?.name ?? '';
      const evalRes = evaluateTemplateMatch(t, catName, q);
      if (!evalRes.matched) continue;
      matches.push({
        template: t,
        score: evalRes.score,
        intentReason: evalRes.intentReason,
      });
    }

    matches.sort((a, b) => {
      if (q && b.score !== a.score) return b.score - a.score;
      if (sortBy === 'newest') {
        return (
          new Date(b.template.updated_at).getTime() -
          new Date(a.template.updated_at).getTime()
        );
      }
      if (sortBy === 'alpha') {
        return a.template.title.localeCompare(b.template.title);
      }
      if (b.template.usage_count !== a.template.usage_count) {
        return b.template.usage_count - a.template.usage_count;
      }
      return (
        new Date(b.template.updated_at).getTime() -
        new Date(a.template.updated_at).getTime()
      );
    });

    return matches;
  }, [
    activeTemplates,
    categoryMap,
    favoriteIds,
    onlyFavorites,
    onlyVerified,
    searchQuery,
    selectedCategoryId,
    sortBy,
  ]);

  const visibleMatches = useMemo(
    () => filteredMatches.slice(0, visibleLimit),
    [filteredMatches, visibleLimit]
  );

  useEffect(() => {
    setKeyboardIdx(0);
    setVisibleLimit(40);
  }, [searchQuery, selectedCategoryId, onlyVerified, onlyFavorites, sortBy]);

  useEffect(() => {
    if (!session || activeTab !== 'search') return;
    const q = searchQuery.trim();
    if (q.length < 3 || filteredMatches.length > 0) return;

    const timer = window.setTimeout(() => {
      void vaultStore.logSearchMiss(q, session.agentName);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [searchQuery, filteredMatches.length, session, activeTab]);

  const executeCopy = async (template: Template, text: string) => {
    const ok = await copyToClipboard(text);
    if (!ok) {
      notify('Clipboard blocked by browser. Please copy manually.', 'error');
      return;
    }
    setJustCopiedId(template.id);
    setSessionCopies((c) => c + 1);
    window.setTimeout(() => {
      setJustCopiedId((curr) => (curr === template.id ? null : curr));
    }, 1600);
    const quip = COPY_QUIPS[Math.floor(Math.random() * COPY_QUIPS.length)];
    notify(quip(template.title), 'success');
    void vaultStore.incrementUsage(template.id);
  };

  const handleDirectCopy = (template: Template, lang: LanguageMode) => {
    const rawBody = getTemplateBody(template, lang);
    const autoFilled = fillPlaceholders(rawBody, autoContextValues);
    void executeCopy(template, autoFilled);
  };

  const handleCopyRequest = (template: Template, lang: LanguageMode) => {
    const rawBody = getTemplateBody(template, lang);
    const autoFilled = fillPlaceholders(rawBody, autoContextValues);
    const remaining = extractPlaceholders(autoFilled);
    if (remaining.length > 0) {
      setFillTarget({ template, lang });
      return;
    }
    void executeCopy(template, autoFilled);
  };

  useEffect(() => {
    if (!session) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('search');
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
        return;
      }

      if (
        !isInput &&
        e.key === '/' &&
        !editorTarget &&
        !fillTarget &&
        !historyTarget &&
        !showAdminModal
      ) {
        e.preventDefault();
        setActiveTab('search');
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
        return;
      }

      if (e.key === 'Escape') {
        if (fillTarget) setFillTarget(null);
        else if (editorTarget) setEditorTarget(null);
        else if (historyTarget) setHistoryTarget(null);
        else if (showAdminModal) setShowAdminModal(false);
        else if (searchQuery) setSearchQuery('');
        return;
      }

      if (
        activeTab === 'search' &&
        !editorTarget &&
        !fillTarget &&
        !historyTarget &&
        !showAdminModal &&
        visibleMatches.length > 0 &&
        (target === searchInputRef.current || !isInput)
      ) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setKeyboardIdx((prev) => Math.min(prev + 1, visibleMatches.length - 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setKeyboardIdx((prev) => Math.max(prev - 1, 0));
        } else if (e.key === 'Enter' && document.activeElement === searchInputRef.current) {
          e.preventDefault();
          const chosen = visibleMatches[keyboardIdx];
          if (chosen) handleCopyRequest(chosen.template, session.preferredLang);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    session,
    activeTab,
    editorTarget,
    fillTarget,
    historyTarget,
    showAdminModal,
    searchQuery,
    visibleMatches,
    keyboardIdx,
    autoContextValues,
  ]);

  if (!session) {
    return <WorkspaceGate onLogin={(s) => updateSession(s)} />;
  }

  const handleQueueToggle = (template: Template, lang: LanguageMode) => {
    setReplyQueue((prev) => {
      const exists = prev.some((item) => item.template.id === template.id);
      if (exists) return prev.filter((item) => item.template.id !== template.id);
      return [...prev, { template, lang }];
    });
  };

  const handleMoveQueue = (index: number, dir: -1 | 1) => {
    setReplyQueue((prev) => {
      const next = [...prev];
      const swapIdx = index + dir;
      if (swapIdx < 0 || swapIdx >= next.length) return prev;
      [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
      return next;
    });
  };

  const handleArchiveTemplate = async (template: Template) => {
    await vaultStore.setTemplateStatus(template.id, 'archived', session.agentName);
    notify(`Moved "${template.title}" to Trash`, 'info', () => {
      void vaultStore.setTemplateStatus(template.id, 'active', session.agentName);
    });
  };

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const res = await installPromptEvent.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPromptEvent(null);
      notify('🎉 XtraReply installed as a Desktop App!', 'success');
    }
  };

  const quickStripTemplates =
    quickStripMode === 'favorites' ? favoriteTemplates : pinnedTemplates;

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 pb-24">
      <HeaderBar
        session={session}
        activeTab={activeTab}
        syncMode={vault.syncMode}
        activeCount={activeTemplates.length}
        archivedCount={archivedCount}
        sessionCopies={sessionCopies}
        canInstallApp={Boolean(installPromptEvent)}
        onInstallApp={() => void handleInstallApp()}
        onTabChange={setActiveTab}
        onLangChange={(lang) => updateSession({ ...session, preferredLang: lang })}
        onToggleCompact={() =>
          updateSession({ ...session, compactMode: !session.compactMode })
        }
        onNewTemplate={() => setEditorTarget({ template: null })}
        onOpenNoticeEditor={() => {
          setActiveTab('insights');
          setOpenNoticePromptTick((t) => t + 1);
        }}
        onOpenAdminUnlock={() => setShowAdminModal(true)}
        onLogout={() => updateSession(null)}
      />

      {/* Live Team Notice / Alert Strip */}
      <TeamNoticeBanner
        key={`notice-${openNoticePromptTick}`}
        notice={vault.teamNotice}
        isAdmin={session.isAdmin}
        dismissedAt={dismissedNoticeAt}
        onDismiss={(updatedAt) => setDismissedNoticeAt(updatedAt)}
        onSaveNotice={async (msg, tone, active) => {
          await vaultStore.saveTeamNotice(msg, tone, active, session.agentName);
          setDismissedNoticeAt(null);
          notify(active ? '📢 Live Team Notice published!' : 'Notice cleared.', 'success');
        }}
      />

      {/* Cloud Sync Error Alert (prevents silent Local Fallback confusion) */}
      {vault.syncMode === 'supabase-error' && (
        <div className="bg-rose-50 border-b border-rose-200 text-rose-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                <strong>Cloud Sync Offline:</strong> {vault.errorMessage}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('insights')}
              className="font-semibold text-rose-700 underline hover:text-rose-900 cursor-pointer shrink-0"
            >
              Check Sync Details →
            </button>
          </div>
        </div>
      )}

      <main
        ref={mainRef}
        className={`mx-auto px-4 sm:px-6 py-5 ${
          session.compactMode ? 'max-w-md' : 'max-w-7xl'
        }`}
      >
        {activeTab === 'search' && (
          <div className="space-y-4">
            {/* Active Customer Context Auto-Fill Bar */}
            <CustomerContextBar
              context={customerCtx}
              agentName={session.agentName}
              compactMode={session.compactMode}
              onChange={setCustomerCtx}
              onReset={() => {
                setCustomerCtx({ name: '', orderId: '', amount: '' });
                notify('Cleared customer context for next chat!', 'info');
              }}
            />

            {/* Eye-Catching Search Hero */}
            <section className="hero-anim bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_8px_28px_-10px_rgba(79,70,229,0.12)] space-y-4">
              <div className="relative">
                <Search className="w-5 h-5 text-[#4F46E5] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="quick-search-input"
                  name="quickSearch"
                  aria-label="Search reply templates"
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search reply, /shortcode, or natural phrase (e.g. 'parcel tuta hai', 'paise wapas')..."
                  className="w-full h-12 pl-12 pr-28 text-[15px] text-slate-900 bg-slate-50/70 focus:bg-white rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-[#4F46E5]/15 focus:border-[#4F46E5] transition placeholder:text-slate-400"
                />
                {searchQuery ? (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-xl cursor-pointer transition"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center gap-1 absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-mono font-medium text-slate-400 bg-white border border-slate-200 px-2 py-1 rounded-lg">
                    Ctrl + K
                  </kbd>
                )}
              </div>

              {/* Clean Category Pills + Favorites + Sort */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                  <button
                    onClick={() => {
                      setSelectedCategoryId('all');
                      setOnlyFavorites(false);
                    }}
                    className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border cursor-pointer transition ${
                      selectedCategoryId === 'all' && !onlyFavorites
                        ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    All Replies ({activeTemplates.length})
                  </button>

                  <button
                    onClick={() => setOnlyFavorites((v) => !v)}
                    className={`shrink-0 inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full border cursor-pointer transition ${
                      onlyFavorites
                        ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-xs'
                        : 'bg-amber-50/70 text-amber-800 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${onlyFavorites ? 'fill-slate-950' : 'fill-amber-400 text-amber-500'}`} />
                    My Favs ({favoriteTemplates.length})
                  </button>

                  {vault.categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer transition ${
                        selectedCategoryId === cat.id
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 ml-auto text-xs">
                  <label
                    htmlFor="filter-verified-only"
                    className="inline-flex items-center gap-1.5 text-slate-600 font-medium cursor-pointer select-none"
                  >
                    <input
                      id="filter-verified-only"
                      type="checkbox"
                      checked={onlyVerified}
                      onChange={(e) => setOnlyVerified(e.target.checked)}
                      className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                    />
                    Verified only
                  </label>

                  <div className="inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      id="sort-templates-select"
                      aria-label="Sort templates"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'usage' | 'newest' | 'alpha')
                      }
                      className="text-xs font-medium bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="usage">Most Used</option>
                      <option value="newest">Newest</option>
                      <option value="alpha">A → Z</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            {/* 1-Click Quick-Copy Strip (Team Pinned vs ⭐ My Favorites) */}
            {!searchQuery && (
              <section className="hero-anim flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-semibold">
                    <button
                      onClick={() => setQuickStripMode('pinned')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer transition ${
                        quickStripMode === 'pinned'
                          ? 'bg-[#4F46E5] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                      Team Pinned ({pinnedTemplates.length})
                    </button>
                    <button
                      onClick={() => setQuickStripMode('favorites')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer transition ${
                        quickStripMode === 'favorites'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      My Favorites ({favoriteTemplates.length})
                    </button>
                  </div>

                  {searchQuery === '' && quickStripMode === 'favorites' && favoriteTemplates.length === 0 && (
                    <span className="text-[11px] text-slate-500">
                      Click ⭐ on any card to add your personal favorites!
                    </span>
                  )}
                </div>

                {quickStripTemplates.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {quickStripTemplates.map((tpl) => {
                      const isCopied = justCopiedId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          onClick={() => handleCopyRequest(tpl, session.preferredLang)}
                          title={`Click to copy: ${tpl.title}`}
                          className={`group shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition cursor-pointer shadow-2xs active:scale-95 ${
                            isCopied
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white hover:bg-indigo-50/70 text-slate-800 hover:text-[#4F46E5] border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          {tpl.shortcode && (
                            <span
                              className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                                isCopied
                                  ? 'bg-white/20 text-white'
                                  : 'bg-indigo-50 text-[#4F46E5]'
                              }`}
                            >
                              {tpl.shortcode}
                            </span>
                          )}
                          <span>{tpl.title}</span>
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-300 group-hover:text-[#4F46E5] transition" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Smart Intent Indicator when intent matching activates */}
            {searchQuery.trim() && visibleMatches.some((m) => m.intentReason) && (
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 bg-violet-50 border border-violet-200 px-3 py-1.5 rounded-xl">
                <Sparkles className="w-3.5 h-3.5" />
                Smart Intent Search active — showing replies matching your phrase intent
              </div>
            )}

            {/* Results Grid */}
            {filteredMatches.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
                <p className="text-base font-display font-bold text-slate-800">
                  {onlyFavorites
                    ? 'No personal favorites match this filter yet'
                    : `No replies found for "${searchQuery}"`}
                </p>
                <p className="text-xs text-slate-500">
                  {onlyFavorites
                    ? 'Click the ⭐ star icon on any template card to save it to your personal favorites.'
                    : 'Create a new reply template right now and it will go live for the entire team.'}
                </p>
                {!onlyFavorites && (
                  <button
                    onClick={() =>
                      setEditorTarget({ template: null, prefillTitle: searchQuery })
                    }
                    className="inline-flex items-center gap-1.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer shadow-sm"
                  >
                    + Create Live Reply for "{searchQuery}"
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  className={`grid gap-4 ${
                    session.compactMode
                      ? 'grid-cols-1'
                      : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {visibleMatches.map(({ template: tpl, intentReason }, idx) => (
                    <TemplateCard
                      key={tpl.id}
                      template={tpl}
                      category={categoryMap.get(tpl.category_id)}
                      preferredLang={session.preferredLang}
                      searchQuery={searchQuery}
                      intentReason={intentReason}
                      autoContextValues={autoContextValues}
                      compactMode={session.compactMode}
                      isKeyboardSelected={idx === keyboardIdx && searchQuery.length > 0}
                      isQueued={replyQueue.some((q) => q.template.id === tpl.id)}
                      isFavorite={favoriteIds.includes(tpl.id)}
                      justCopiedId={justCopiedId}
                      onCopy={handleCopyRequest}
                      onDirectCopy={handleDirectCopy}
                      onQueueToggle={handleQueueToggle}
                      onEdit={(item) => setEditorTarget({ template: item })}
                      onViewHistory={(item) => setHistoryTarget(item)}
                      onTogglePin={(item) =>
                        void vaultStore.updateTemplate(
                          item.id,
                          { is_pinned: !item.is_pinned },
                          session.agentName
                        )
                      }
                      onToggleFavorite={toggleFavorite}
                      onArchive={handleArchiveTemplate}
                      onSelectCategory={(catId) => setSelectedCategoryId(catId)}
                    />
                  ))}
                </div>

                {filteredMatches.length > visibleLimit && (
                  <div className="flex justify-center pt-2">
                    <button
                      onClick={() => setVisibleLimit((prev) => prev + 40)}
                      className="text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl cursor-pointer shadow-2xs"
                    >
                      Show More ({filteredMatches.length - visibleLimit} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <CategoriesTab
            categories={vault.categories}
            templates={vault.templates}
            isAdmin={session.isAdmin}
            onAddCategory={async (name, color) => {
              await vaultStore.addCategory(name, color);
              notify(`Category "${name}" added!`, 'success');
            }}
            onDeleteCategory={async (id, fallbackId) => {
              await vaultStore.deleteCategory(id, fallbackId);
              notify('Category deleted and templates reassigned.', 'info');
            }}
            onJumpToCategory={(catId) => {
              setSelectedCategoryId(catId);
              setActiveTab('search');
            }}
          />
        )}

        {activeTab === 'import' && (
          <ImportExportTab
            categories={vault.categories}
            templates={vault.templates}
            agentName={session.agentName}
            onBulkImport={(rows) => vaultStore.bulkImportTemplates(rows)}
            onNotify={(msg, type) => notify(msg, type)}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsSyncTab
            templates={vault.templates}
            searchMisses={vault.searchMisses}
            teamNotice={vault.teamNotice}
            syncMode={vault.syncMode}
            syncError={vault.errorMessage}
            isAdmin={session.isAdmin}
            canInstallApp={Boolean(installPromptEvent)}
            onInstallApp={() => void handleInstallApp()}
            onCreateFromMiss={(query, missId) =>
              setEditorTarget({ template: null, prefillTitle: query, missId })
            }
            onResolveMiss={(id) => vaultStore.resolveSearchMiss(id)}
            onRestoreTemplate={async (id) => {
              await vaultStore.setTemplateStatus(id, 'active', session.agentName);
              notify('Template restored to active vault!', 'success');
            }}
            onPermanentDelete={async (id) => {
              await vaultStore.permanentDeleteTemplate(id);
              notify('Template permanently deleted.', 'info');
            }}
            onSaveNotice={async (msg, tone, active) => {
              await vaultStore.saveTeamNotice(msg, tone, active, session.agentName);
              setDismissedNoticeAt(null);
            }}
            onReconnectSync={() => vaultStore.reconnect()}
            onOpenAdminUnlock={() => setShowAdminModal(true)}
            onNotify={(msg, type) => notify(msg, type)}
          />
        )}
      </main>

      <ReplyQueueBar
        items={replyQueue}
        onMove={handleMoveQueue}
        onRemove={(id) =>
          setReplyQueue((prev) => prev.filter((item) => item.template.id !== id))
        }
        onClear={() => setReplyQueue([])}
        onCopyCombined={async (text) => {
          const filledCombined = fillPlaceholders(text, autoContextValues);
          const ok = await copyToClipboard(filledCombined);
          if (ok) {
            setSessionCopies((c) => c + 1);
            notify(`⚡ Combined ${replyQueue.length} replies copied!`, 'success');
            setReplyQueue([]);
          }
        }}
      />

      {fillTarget && (
        <PlaceholderFillModal
          template={fillTarget.template}
          lang={fillTarget.lang}
          initialValues={autoContextValues}
          onCopyFinal={(text) => {
            void executeCopy(fillTarget.template, text);
            setFillTarget(null);
          }}
          onClose={() => setFillTarget(null)}
        />
      )}

      {editorTarget && (
        <TemplateEditorModal
          categories={vault.categories}
          initialTemplate={editorTarget.template}
          prefillTitle={editorTarget.prefillTitle}
          agentName={session.agentName}
          isAdmin={session.isAdmin}
          onSave={async (payload) => {
            if (payload.id) {
              await vaultStore.updateTemplate(payload.id, payload, session.agentName);
              notify(`Updated "${payload.title}" live (saved to history)!`, 'success');
            } else {
              await vaultStore.addTemplate({
                title: payload.title,
                shortcode: payload.shortcode,
                category_id: payload.category_id,
                body_hinglish: payload.body_hinglish,
                body_english: payload.body_english,
                tags: payload.tags,
                is_pinned: payload.is_pinned,
                is_verified: payload.is_verified,
                created_by: session.agentName,
                updated_by: session.agentName,
              });
              if (editorTarget.missId) {
                await vaultStore.resolveSearchMiss(editorTarget.missId);
              }
              notify(
                `🚀 Live! "${payload.title}" published (Added by: ${session.agentName})`,
                'success'
              );
            }
          }}
          onClose={() => setEditorTarget(null)}
        />
      )}

      {historyTarget && (
        <TemplateHistoryModal
          template={
            vault.templates.find((t) => t.id === historyTarget.id) ?? historyTarget
          }
          onRestore={async (revision) => {
            await vaultStore.restoreRevision(
              historyTarget.id,
              revision,
              session.agentName
            );
            notify(`Restored "${historyTarget.title}" to v${revision.version}!`, 'success');
          }}
          onClose={() => setHistoryTarget(null)}
        />
      )}

      {showAdminModal && (
        <AdminPinModal
          onUnlock={() => {
            updateSession({ ...session, isAdmin: true });
            notify('👑 Team Lead Admin Mode unlocked!', 'success');
          }}
          onClose={() => setShowAdminModal(false)}
        />
      )}

      {/* Toast Stack */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Info className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
            {toast.undoAction && (
              <button
                onClick={() => {
                  toast.undoAction?.();
                  setToasts((prev) => prev.filter((t) => t.id !== toast.id));
                }}
                className="underline font-bold ml-1 cursor-pointer"
              >
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
