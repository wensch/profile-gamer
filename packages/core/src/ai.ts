import type { AppSupabase } from "./supabase";

export type AskOptions = {
  /** Instrução de sistema opcional (papel/estilo da resposta). */
  system?: string;
};

/**
 * Cliente de IA. Não existe chave de IA no app: a chamada vai para a
 * Edge Function `ai-gateway`, que guarda a chave do Gemini no servidor
 * e só responde para usuários logados.
 */
export function createAiClient(supabase: AppSupabase) {
  return {
    async ask(prompt: string, opts: AskOptions = {}): Promise<string> {
      const { data, error } = await supabase.functions.invoke<{ text?: string; error?: string }>(
        "ai-gateway",
        { body: { prompt, system: opts.system } },
      );
      if (error) throw error;
      if (!data?.text) throw new Error(data?.error ?? "Resposta vazia da IA");
      return data.text;
    },
  };
}

export type AiClient = ReturnType<typeof createAiClient>;
