import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  diagnosePublicSupabaseConfig,
  normalizeEnvValue,
  SupabaseConfigReason,
} from './multiplayerLogic';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  configured: boolean;
  reason: SupabaseConfigReason;
  hasUrl: boolean;
  hasKey: boolean;
} {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
  const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '';
  const url = normalizeEnvValue(rawUrl).replace(/\/+$/, '');
  const anonKey = normalizeEnvValue(rawKey);
  const diag = diagnosePublicSupabaseConfig(url, anonKey);

  return {
    url,
    anonKey,
    configured: diag.configured,
    reason: diag.reason,
    hasUrl: diag.hasUrl,
    hasKey: diag.hasKey,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;
  if (!cachedClient) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      realtime: {
        params: {
          eventsPerSecond: 30,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedClient;
}
