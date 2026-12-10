import { createAiClient, createSupabaseClient } from "@app/core";

// O Next só embute variáveis acessadas literalmente como process.env.NEXT_PUBLIC_X.
export const supabase = createSupabaseClient({
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  detectSessionInUrl: true,
});

export const ai = createAiClient(supabase);
