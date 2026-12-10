import { createClient, type SupabaseClient, type SupportedStorage } from "@supabase/supabase-js";

export type SupabaseConfig = {
  url: string | undefined;
  anonKey: string | undefined;
  /** Mobile: passe o AsyncStorage. Web: deixe vazio. */
  storage?: SupportedStorage;
  /** Web: true (lê o token do link de login). Mobile: false. */
  detectSessionInUrl?: boolean;
};

export type AppSupabase = SupabaseClient;

export function createSupabaseClient(cfg: SupabaseConfig): AppSupabase {
  if (!cfg.url || !cfg.anonKey) {
    throw new Error(
      "Supabase não configurado. Preencha o .env e rode `pnpm env` (ou `pnpm bootstrap <nome>`).",
    );
  }
  return createClient(cfg.url, cfg.anonKey, {
    auth: {
      storage: cfg.storage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: cfg.detectSessionInUrl ?? false,
    },
  });
}
