export type LanguageMode = 'hinglish' | 'english';

export type TemplateStatus = 'active' | 'archived';

export type CategoryColor =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'slate';

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  sort_order: number;
}

export interface TemplateRevision {
  version: number;
  title: string;
  shortcode: string;
  category_id: string;
  body_hinglish: string;
  body_english: string;
  edited_by: string;
  edited_at: string;
}

export interface Template {
  id: string;
  title: string;
  shortcode: string;
  category_id: string;
  body_hinglish: string;
  body_english: string;
  tags: string[];
  is_pinned: boolean;
  is_verified: boolean;
  usage_count: number;
  status: TemplateStatus;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  history?: TemplateRevision[];
}

export interface TeamNotice {
  id: string;
  message: string;
  tone: 'info' | 'warning' | 'promo';
  active: boolean;
  updated_by: string;
  updated_at: string;
}

export interface CustomerContext {
  name: string;
  orderId: string;
  amount: string;
}

export interface SearchMiss {
  id: string;
  query: string;
  searched_by: string;
  resolved: boolean;
  created_at: string;
}

export interface AgentSession {
  agentName: string;
  isAdmin: boolean;
  preferredLang: LanguageMode;
  compactMode: boolean;
  loggedInAt: string;
}

export type SyncMode = 'local' | 'supabase-live' | 'supabase-connecting' | 'supabase-error';

export type ActiveTab = 'search' | 'categories' | 'import' | 'insights';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
  undoAction?: () => void;
}
