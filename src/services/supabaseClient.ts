import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'runtime' | 'none';
}

const RUNTIME_CFG_KEY = 'xtrareply_supabase_runtime_cfg';

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { url?: string; anonKey?: string };
      if (parsed.url?.trim() && parsed.anonKey?.trim()) {
        return {
          url: parsed.url.trim(),
          anonKey: parsed.anonKey.trim(),
          source: 'runtime',
        };
      }
    }
  } catch {
    // Ignore invalid storage
  }

  return { url: '', anonKey: '', source: 'none' };
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): void {
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();
  if (!trimmedUrl || !trimmedKey) {
    localStorage.removeItem(RUNTIME_CFG_KEY);
    return;
  }
  localStorage.setItem(
    RUNTIME_CFG_KEY,
    JSON.stringify({ url: trimmedUrl, anonKey: trimmedKey })
  );
}

export function createSupabaseFromConfig(cfg: SupabaseConfig): SupabaseClient | null {
  if (!cfg.url || !cfg.anonKey) return null;
  return createClient(cfg.url, cfg.anonKey, {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}

export const WORKSPACE_PASSCODE: string =
  (import.meta.env.VITE_TEAM_PASSCODE as string | undefined)?.trim() || 'xtrareply2026';

export const ADMIN_PIN: string =
  (import.meta.env.VITE_ADMIN_PIN as string | undefined)?.trim() || '2468';
