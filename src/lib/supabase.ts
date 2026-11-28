import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_PUBLIC_SUPABASE_URL = 'https://lbilpakkyvvpyuuhihgt.supabase.co';
const DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_76AOxAEAy7PZUCh7NJMeKQ_8ciJ_4Ng';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
const isExplicitLocalOnly =
  rawUrl.toLowerCase() === 'local' || rawKey.toLowerCase() === 'local';

const supabaseUrl = isExplicitLocalOnly ? '' : rawUrl || DEFAULT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = isExplicitLocalOnly
  ? ''
  : rawKey || DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseEnabled = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseEnabled
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export type BackendMode = 'supabase' | 'local';

export function getBackendMode(): BackendMode {
  return isSupabaseEnabled ? 'supabase' : 'local';
}
