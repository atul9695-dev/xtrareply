import { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { DEFAULT_CATEGORIES, DEFAULT_TEMPLATES } from '../data/seed';
import {
  Category,
  SearchMiss,
  SyncMode,
  TeamNotice,
  Template,
  TemplateRevision,
} from '../types';
import {
  createSupabaseFromConfig,
  getSupabaseConfig,
} from './supabaseClient';

const LS_KEYS = {
  categories: 'xtrareply_categories_v1',
  templates: 'xtrareply_templates_v1',
  misses: 'xtrareply_search_misses_v1',
  notice: 'xtrareply_team_notice_v1',
};

const CHANNEL_NAME = 'xtrareply_local_sync_v1';

export interface VaultState {
  categories: Category[];
  templates: Template[];
  searchMisses: SearchMiss[];
  teamNotice: TeamNotice | null;
  syncMode: SyncMode;
  errorMessage?: string;
}

type Listener = (state: VaultState) => void;

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object') {
    const obj = err as { message?: unknown; code?: unknown; hint?: unknown; details?: unknown };
    const parts = [obj.message, obj.code, obj.details, obj.hint]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    if (parts.length > 0) return parts.join(' | ');
  }
  return 'Unable to connect to Supabase';
}

class VaultStore {
  private state: VaultState = {
    categories: DEFAULT_CATEGORIES,
    templates: DEFAULT_TEMPLATES,
    searchMisses: [],
    teamNotice: null,
    syncMode: 'local',
  };

  private listeners = new Set<Listener>();
  private supabase: SupabaseClient | null = null;
  private realtimeChannel: RealtimeChannel | null = null;
  private broadcast: BroadcastChannel | null = null;
  private pollTimer: number | null = null;
  private initialized = false;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private setState(partial: Partial<VaultState>): void {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    this.setupLocalBroadcast();
    this.setupCloudVisibilitySync();
    await this.reconnect();
  }

  async reconnect(): Promise<void> {
    await this.teardownSupabase();
    const cfg = getSupabaseConfig();

    if (!cfg.url || !cfg.anonKey) {
      this.loadLocalState();
      this.setState({ syncMode: 'local', errorMessage: undefined });
      return;
    }

    this.setState({ syncMode: 'supabase-connecting', errorMessage: undefined });
    const client = createSupabaseFromConfig(cfg);
    if (!client) {
      this.loadLocalState();
      this.setState({ syncMode: 'local' });
      return;
    }

    this.supabase = client;
    try {
      const [catRes, tplRes, missRes, noticeRes] = await Promise.all([
        client.from('categories').select('*').order('sort_order', { ascending: true }),
        client.from('templates').select('*').order('updated_at', { ascending: false }),
        client
          .from('search_misses')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        client.from('team_notices').select('*').eq('id', 'global').maybeSingle(),
      ]);

      if (catRes.error) throw catRes.error;
      if (tplRes.error) throw tplRes.error;
      if (missRes.error) throw missRes.error;

      let categories = (catRes.data as Category[]) || [];
      let templates = (tplRes.data as Template[]) || [];

      if (categories.length === 0) {
        const { error: seedCatErr } = await client
          .from('categories')
          .upsert(DEFAULT_CATEGORIES, { onConflict: 'id' });
        if (!seedCatErr) {
          categories = DEFAULT_CATEGORIES;
        }
      }
      if (templates.length === 0) {
        const starterRows = DEFAULT_TEMPLATES.map(({ id: _unused, ...rest }) => rest);
        const { data: seeded, error: seedTplErr } = await client
          .from('templates')
          .insert(starterRows)
          .select('*');
        if (!seedTplErr && seeded) {
          templates = seeded as Template[];
        }
      }

      const teamNotice = !noticeRes.error && noticeRes.data
        ? (noticeRes.data as TeamNotice)
        : this.readStorage<TeamNotice | null>(LS_KEYS.notice, null);

      this.setState({
        categories,
        templates,
        searchMisses: (missRes.data as SearchMiss[]) || [],
        teamNotice,
        syncMode: 'supabase-live',
        errorMessage: undefined,
      });

      this.subscribeRealtime(client);
      this.startBackupPolling();
    } catch (err) {
      const msg = extractErrorMessage(err);
      this.loadLocalState();
      this.setState({
        syncMode: 'supabase-error',
        errorMessage: `${msg} — running in Local Fallback mode.`,
      });
    }
  }

  private subscribeRealtime(client: SupabaseClient): void {
    this.realtimeChannel = client
      .channel('xtrareply-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'templates' },
        () => {
          void this.refreshTemplatesFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        () => {
          void this.refreshCategoriesFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'search_misses' },
        () => {
          void this.refreshMissesFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'team_notices' },
        () => {
          void this.refreshNoticeFromSupabase();
        }
      )
      .subscribe();
  }

  private async refreshTemplatesFromSupabase(): Promise<void> {
    if (!this.supabase) return;
    const { data, error } = await this.supabase
      .from('templates')
      .select('*')
      .order('updated_at', { ascending: false });
    if (!error && data) {
      this.setState({ templates: data as Template[] });
    }
  }

  private async refreshCategoriesFromSupabase(): Promise<void> {
    if (!this.supabase) return;
    const { data, error } = await this.supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data) {
      this.setState({ categories: data as Category[] });
    }
  }

  private async refreshMissesFromSupabase(): Promise<void> {
    if (!this.supabase) return;
    const { data, error } = await this.supabase
      .from('search_misses')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && data) {
      this.setState({ searchMisses: data as SearchMiss[] });
    }
  }

  private async refreshNoticeFromSupabase(): Promise<void> {
    if (!this.supabase) return;
    const { data, error } = await this.supabase
      .from('team_notices')
      .select('*')
      .eq('id', 'global')
      .maybeSingle();
    if (!error) {
      this.setState({ teamNotice: (data as TeamNotice | null) ?? null });
    }
  }

  private async refreshAllFromSupabase(): Promise<void> {
    if (!this.supabase || this.state.syncMode !== 'supabase-live') return;
    await Promise.all([
      this.refreshCategoriesFromSupabase(),
      this.refreshTemplatesFromSupabase(),
      this.refreshMissesFromSupabase(),
      this.refreshNoticeFromSupabase(),
    ]);
  }

  private startBackupPolling(): void {
    this.stopBackupPolling();
    if (typeof window === 'undefined') return;
    this.pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.refreshAllFromSupabase();
      }
    }, 15000);
  }

  private stopBackupPolling(): void {
    if (this.pollTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private setupCloudVisibilitySync(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void this.refreshAllFromSupabase();
      }
    });
    window.addEventListener('focus', () => {
      void this.refreshAllFromSupabase();
    });
  }

  private async teardownSupabase(): Promise<void> {
    this.stopBackupPolling();
    if (this.realtimeChannel && this.supabase) {
      await this.supabase.removeChannel(this.realtimeChannel);
    }
    this.realtimeChannel = null;
    this.supabase = null;
  }

  private setupLocalBroadcast(): void {
    if (typeof BroadcastChannel !== 'undefined') {
      this.broadcast = new BroadcastChannel(CHANNEL_NAME);
      this.broadcast.onmessage = () => {
        if (this.state.syncMode !== 'supabase-live') {
          this.loadLocalState();
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (
          this.state.syncMode !== 'supabase-live' &&
          (e.key === LS_KEYS.templates ||
            e.key === LS_KEYS.categories ||
            e.key === LS_KEYS.misses ||
            e.key === LS_KEYS.notice)
        ) {
          this.loadLocalState();
        }
      });
    }
  }

  private loadLocalState(): void {
    const categories = this.readStorage<Category[]>(LS_KEYS.categories, DEFAULT_CATEGORIES);
    const templates = this.readStorage<Template[]>(LS_KEYS.templates, DEFAULT_TEMPLATES);
    const searchMisses = this.readStorage<SearchMiss[]>(LS_KEYS.misses, []);
    const teamNotice = this.readStorage<TeamNotice | null>(LS_KEYS.notice, null);

    if (!localStorage.getItem(LS_KEYS.categories)) {
      localStorage.setItem(LS_KEYS.categories, JSON.stringify(categories));
    }
    if (!localStorage.getItem(LS_KEYS.templates)) {
      localStorage.setItem(LS_KEYS.templates, JSON.stringify(templates));
    }

    this.setState({ categories, templates, searchMisses, teamNotice });
  }

  private readStorage<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private persistLocal(): void {
    localStorage.setItem(LS_KEYS.categories, JSON.stringify(this.state.categories));
    localStorage.setItem(LS_KEYS.templates, JSON.stringify(this.state.templates));
    localStorage.setItem(LS_KEYS.misses, JSON.stringify(this.state.searchMisses));
    if (this.state.teamNotice) {
      localStorage.setItem(LS_KEYS.notice, JSON.stringify(this.state.teamNotice));
    } else {
      localStorage.removeItem(LS_KEYS.notice);
    }
    this.broadcast?.postMessage({ updatedAt: Date.now() });
  }

  // --- CRUD Operations ---

  async addTemplate(
    input: Omit<
      Template,
      'id' | 'usage_count' | 'status' | 'created_at' | 'updated_at' | 'history'
    >
  ): Promise<Template> {
    const timestamp = new Date().toISOString();
    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      const { data, error } = await this.supabase
        .from('templates')
        .insert({
          ...input,
          usage_count: 0,
          status: 'active',
          created_at: timestamp,
          updated_at: timestamp,
        })
        .select('*')
        .single();
      if (error) throw error;
      const created = data as Template;
      this.setState({
        templates: [created, ...this.state.templates.filter((t) => t.id !== created.id)],
      });
      return created;
    }

    const created: Template = {
      ...input,
      id: `tpl-${crypto.randomUUID()}`,
      usage_count: 0,
      status: 'active',
      history: [],
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.setState({ templates: [created, ...this.state.templates] });
    this.persistLocal();
    return created;
  }

  async updateTemplate(
    id: string,
    updates: Partial<Template>,
    agentName: string
  ): Promise<void> {
    const existing = this.state.templates.find((t) => t.id === id);
    const timestamp = new Date().toISOString();

    let nextHistory = existing?.history ?? [];
    if (existing) {
      const contentChanged =
        (updates.title !== undefined && updates.title !== existing.title) ||
        (updates.shortcode !== undefined && updates.shortcode !== existing.shortcode) ||
        (updates.category_id !== undefined && updates.category_id !== existing.category_id) ||
        (updates.body_hinglish !== undefined &&
          updates.body_hinglish !== existing.body_hinglish) ||
        (updates.body_english !== undefined &&
          updates.body_english !== existing.body_english);

      if (contentChanged) {
        const snapshot: TemplateRevision = {
          version: (existing.history?.[0]?.version ?? existing.history?.length ?? 0) + 1,
          title: existing.title,
          shortcode: existing.shortcode,
          category_id: existing.category_id,
          body_hinglish: existing.body_hinglish,
          body_english: existing.body_english,
          edited_by: agentName,
          edited_at: timestamp,
        };
        nextHistory = [snapshot, ...(existing.history ?? [])].slice(0, 10);
      }
    }

    const patch: Partial<Template> = {
      ...updates,
      history: nextHistory,
      updated_by: agentName,
      updated_at: timestamp,
    };

    this.setState({
      templates: this.state.templates.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      const { error } = await this.supabase.from('templates').update(patch).eq('id', id);
      // Graceful fallback if remote table hasn't added `history` column yet
      if (error && 'history' in patch) {
        const { history: _omit, ...patchWithoutHistory } = patch;
        await this.supabase.from('templates').update(patchWithoutHistory).eq('id', id);
      }
      return;
    }
    this.persistLocal();
  }

  async restoreRevision(
    templateId: string,
    revision: TemplateRevision,
    agentName: string
  ): Promise<void> {
    await this.updateTemplate(
      templateId,
      {
        title: revision.title,
        shortcode: revision.shortcode,
        category_id: revision.category_id,
        body_hinglish: revision.body_hinglish,
        body_english: revision.body_english,
      },
      agentName
    );
  }

  async incrementUsage(id: string): Promise<void> {
    const target = this.state.templates.find((t) => t.id === id);
    if (!target) return;
    const nextCount = target.usage_count + 1;

    this.setState({
      templates: this.state.templates.map((t) =>
        t.id === id ? { ...t, usage_count: nextCount } : t
      ),
    });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase
        .from('templates')
        .update({ usage_count: nextCount })
        .eq('id', id);
      return;
    }
    this.persistLocal();
  }

  async setTemplateStatus(
    id: string,
    status: 'active' | 'archived',
    agentName: string
  ): Promise<void> {
    await this.updateTemplate(id, { status }, agentName);
  }

  async permanentDeleteTemplate(id: string): Promise<void> {
    this.setState({
      templates: this.state.templates.filter((t) => t.id !== id),
    });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase.from('templates').delete().eq('id', id);
      return;
    }
    this.persistLocal();
  }

  // --- Team Notice Operations ---

  async saveTeamNotice(
    message: string,
    tone: TeamNotice['tone'],
    active: boolean,
    agentName: string
  ): Promise<void> {
    const notice: TeamNotice = {
      id: 'global',
      message: message.trim(),
      tone,
      active: active && message.trim().length > 0,
      updated_by: agentName,
      updated_at: new Date().toISOString(),
    };
    this.setState({ teamNotice: notice });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase.from('team_notices').upsert(notice, { onConflict: 'id' });
    }
    this.persistLocal();
  }

  async addCategory(name: string, color: Category['color']): Promise<Category> {
    const id = `cat-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-3)}`;
    const nextOrder =
      this.state.categories.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;
    const category: Category = { id, name: name.trim(), color, sort_order: nextOrder };

    this.setState({ categories: [...this.state.categories, category] });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      const { error } = await this.supabase.from('categories').insert(category);
      if (error) {
        await this.refreshCategoriesFromSupabase();
        throw error;
      }
      return category;
    }
    this.persistLocal();
    return category;
  }

  async deleteCategory(id: string, fallbackCategoryId: string): Promise<void> {
    if (id === fallbackCategoryId) return;
    const updatedTemplates = this.state.templates.map((t) =>
      t.category_id === id ? { ...t, category_id: fallbackCategoryId } : t
    );
    this.setState({
      categories: this.state.categories.filter((c) => c.id !== id),
      templates: updatedTemplates,
    });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase
        .from('templates')
        .update({ category_id: fallbackCategoryId })
        .eq('category_id', id);
      await this.supabase.from('categories').delete().eq('id', id);
      return;
    }
    this.persistLocal();
  }

  async logSearchMiss(query: string, agentName: string): Promise<void> {
    const clean = query.trim();
    if (clean.length < 3) return;
    const duplicateRecent = this.state.searchMisses.some(
      (m) => m.query.toLowerCase() === clean.toLowerCase() && !m.resolved
    );
    if (duplicateRecent) return;

    const entry: SearchMiss = {
      id: `miss-${crypto.randomUUID()}`,
      query: clean,
      searched_by: agentName,
      resolved: false,
      created_at: new Date().toISOString(),
    };

    this.setState({ searchMisses: [entry, ...this.state.searchMisses].slice(0, 100) });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase.from('search_misses').insert({
        query: entry.query,
        searched_by: entry.searched_by,
        resolved: false,
      });
      return;
    }
    this.persistLocal();
  }

  async resolveSearchMiss(id: string): Promise<void> {
    this.setState({
      searchMisses: this.state.searchMisses.map((m) =>
        m.id === id ? { ...m, resolved: true } : m
      ),
    });

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      await this.supabase.from('search_misses').update({ resolved: true }).eq('id', id);
      return;
    }
    this.persistLocal();
  }

  async bulkImportTemplates(
    incoming: Array<
      Omit<Template, 'id' | 'usage_count' | 'status' | 'created_at' | 'updated_at' | 'history'>
    >
  ): Promise<number> {
    if (incoming.length === 0) return 0;
    const timestamp = new Date().toISOString();

    if (this.state.syncMode === 'supabase-live' && this.supabase) {
      const rows = incoming.map((item) => ({
        ...item,
        usage_count: 0,
        status: 'active',
        created_at: timestamp,
        updated_at: timestamp,
      }));
      const { data, error } = await this.supabase.from('templates').insert(rows).select('*');
      if (error) throw error;
      if (data) {
        this.setState({
          templates: [...(data as Template[]), ...this.state.templates],
        });
        return data.length;
      }
      return 0;
    }

    const createdList: Template[] = incoming.map((item) => ({
      ...item,
      id: `tpl-${crypto.randomUUID()}`,
      usage_count: 0,
      status: 'active',
      history: [],
      created_at: timestamp,
      updated_at: timestamp,
    }));
    this.setState({ templates: [...createdList, ...this.state.templates] });
    this.persistLocal();
    return createdList.length;
  }

  resetDemoData(): void {
    this.setState({
      categories: DEFAULT_CATEGORIES,
      templates: DEFAULT_TEMPLATES,
      searchMisses: [],
      teamNotice: null,
    });
    this.persistLocal();
  }
}

export const vaultStore = new VaultStore();
