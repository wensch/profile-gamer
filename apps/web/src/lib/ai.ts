import "server-only";
import { createHash } from "node:crypto";
import { createAiClient, createSupabaseClient, type AppSupabase as SupabaseClient } from "@app/core";
import {
  aiInputHash,
  AI_READING_VERSION,
  AI_SYSTEM,
  buildAiPrompt,
  parseAiReading,
  normalizeTitle,
  type AiReading,
  type Dossier,
} from "@app/core/steam";
import { getStoreMetadata } from "@/lib/steam";

// Leitura por IA sem login do visitante: o servidor entra no Supabase com uma
// conta técnica (só variáveis de servidor, nunca NEXT_PUBLIC_) e chama o ai-gateway.

const TABLE = "profile_gamer_ai_readings";
const CACHE_DAYS = 7;
const DAILY_CAP = 300; // leituras novas por dia, somando todos os visitantes
const IP_LIMIT = 5; // leituras novas por IP por hora
// Teto por IP no dia: sem ele, 3 IPs (5/h cada) esgotavam a cota global do dia para todos.
const IP_DAILY = 10;

export type AiErrorCode = "AI_NOT_CONFIGURED" | "AI_RATE_LIMITED" | "AI_DAILY_CAP" | "AI_FAILED";

export class AiError extends Error {
  constructor(
    public code: AiErrorCode,
    message: string,
    public status = 502,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export function aiConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.PROFILE_GAMER_BOT_EMAIL &&
      process.env.PROFILE_GAMER_BOT_PASSWORD,
  );
}

// --- Sessão da conta técnica (reaproveitada enquanto o token vale) -----------

let session: { client: SupabaseClient; expiresAt: number } | null = null;
let signingIn: Promise<SupabaseClient> | null = null;

export async function botClient(): Promise<SupabaseClient> {
  if (!aiConfigured()) throw new AiError("AI_NOT_CONFIGURED", "Leitura por IA não configurada neste servidor.", 503);
  if (session && session.expiresAt - Date.now() > 60_000) return session.client;
  if (signingIn) return signingIn;

  signingIn = (async () => {
    const client = createSupabaseClient({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      server: true,
    });
    const { data, error } = await client.auth.signInWithPassword({
      email: process.env.PROFILE_GAMER_BOT_EMAIL!,
      password: process.env.PROFILE_GAMER_BOT_PASSWORD!,
    });
    if (error || !data.session) {
      console.error("profile-gamer: login da conta técnica falhou", error?.message);
      throw new AiError("AI_NOT_CONFIGURED", "A conta técnica da IA não conseguiu entrar.", 503);
    }
    session = { client, expiresAt: (data.session.expires_at ?? 0) * 1000 };
    return client;
  })();

  try {
    return await signingIn;
  } finally {
    signingIn = null;
  }
}

// --- Limite por visitante ------------------------------------------------------
// Vale para todas as instâncias: conta no Supabase (tabela profile_gamer_ai_hits) com um hash
// curto do IP que muda todo dia. Se a tabela ainda não existir ou falhar, cai no limite em
// memória da instância (o comportamento antigo), sem derrubar a leitura.

const HITS_TABLE = "profile_gamer_ai_hits";
const hits = new Map<string, number[]>();

function checkIpMemory(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 86_400_000);
  if (recent.length >= IP_DAILY) throw dailyLimited();
  if (recent.filter((t) => now - t < 3_600_000).length >= IP_LIMIT) throw rateLimited();
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
}

function rateLimited() {
  return new AiError("AI_RATE_LIMITED", "Muitas leituras novas em pouco tempo. Tente de novo em uma hora.", 429);
}

function dailyLimited() {
  return new AiError("AI_RATE_LIMITED", "Você já gerou muitas leituras novas hoje. Volte amanhã!", 429);
}

function ipHash(ip: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`profile-gamer:${day}:${ip}`).digest("hex").slice(0, 32);
}

async function checkIp(client: SupabaseClient, ip: string) {
  // O hash muda todo dia, então todas as linhas dele são de hoje.
  const hash = ipHash(ip);
  const { data, error } = await client.from(HITS_TABLE).select("created_at").eq("ip_hash", hash).limit(IP_DAILY);
  if (error) return checkIpMemory(ip);
  const today = data ?? [];
  if (today.length >= IP_DAILY) throw dailyLimited();
  const hourAgo = Date.now() - 3_600_000;
  if (today.filter((r) => Date.parse(r.created_at) >= hourAgo).length >= IP_LIMIT) throw rateLimited();
  const { error: insertError } = await client.from(HITS_TABLE).insert({ ip_hash: hash });
  if (insertError) return checkIpMemory(ip);
  // Faxina a cada leitura nova: a página de privacidade promete apagar o que passou de 24 h.
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  await client.from(HITS_TABLE).delete().lt("created_at", dayAgo);
}

// --- Cache no Supabase --------------------------------------------------------

type Row = { input_hash: string; reading: AiReading; updated_at: string };

export type AiResult = { reading: AiReading; cached: boolean; updatedAt: string };

/** Só lê do cache (não gasta IA). null se não houver leitura. */
export async function getCachedReading(steamId: string): Promise<AiResult | null> {
  if (!aiConfigured()) return null;
  const client = await botClient();
  const { data, error } = await client
    .from(TABLE)
    .select("input_hash, reading, updated_at")
    .eq("steam_id", steamId)
    .maybeSingle<Row>();
  if (error) {
    console.error("profile-gamer: leitura do cache falhou", error.message);
    return null;
  }
  return data ? { reading: data.reading, cached: true, updatedAt: data.updated_at } : null;
}

/** Devolve a leitura do cache se ainda vale; senão gera uma nova. */
// Pedidos simultâneos para o mesmo perfil (clique duplo, vários visitantes) dividem uma
// única chamada à IA em vez de gastar a cota do Gemini várias vezes.
const inFlight = new Map<string, Promise<AiResult>>();

export function getOrCreateReading(dossier: Dossier, ip: string): Promise<AiResult> {
  const key = dossier.profile.steamId;
  const running = inFlight.get(key);
  if (running) return running;
  const p = generateReading(dossier, ip).finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

async function generateReading(dossier: Dossier, ip: string): Promise<AiResult> {
  const client = await botClient();
  const steamId = dossier.profile.steamId;
  const prompt = buildAiPrompt(dossier);
  const hash = aiInputHash(prompt);

  const { data: cached } = await client
    .from(TABLE)
    .select("input_hash, reading, updated_at")
    .eq("steam_id", steamId)
    .maybeSingle<Row>();
  if (cached) {
    const ageDays = (Date.now() - Date.parse(cached.updated_at)) / 86_400_000;
    // Leitura de versão antiga (ex.: sem a trilha escolhida pela IA) é refeita.
    const current = cached.reading?.version === AI_READING_VERSION;
    if (current && (cached.input_hash === hash || ageDays < CACHE_DAYS)) {
      return { reading: cached.reading, cached: true, updatedAt: cached.updated_at };
    }
  }

  await checkIp(client, ip);
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await client.from(TABLE).select("steam_id", { count: "exact", head: true }).gte("updated_at", since);
  if ((count ?? 0) >= DAILY_CAP) {
    throw new AiError("AI_DAILY_CAP", "A cota diária de leituras por IA acabou. Volte amanhã!", 429);
  }

  let reading: AiReading;
  try {
    const text = await createAiClient(client).ask(prompt, { system: AI_SYSTEM });
    reading = parseAiReading(text, dossier);
  } catch (e) {
    console.error("profile-gamer: falha na IA", e instanceof Error ? e.message : e);
    throw new AiError("AI_FAILED", "A IA não conseguiu ler este perfil agora. Tente de novo.", 502);
  }

  reading = { ...reading, recommendations: await withStoreArt(reading.recommendations) };

  const updatedAt = new Date().toISOString();
  const { error } = await client
    .from(TABLE)
    .upsert({ steam_id: steamId, input_hash: hash, reading, updated_at: updatedAt }, { onConflict: "owner_id,steam_id" });
  if (error) console.error("profile-gamer: gravação do cache falhou", error.message);

  return { reading, cached: false, updatedAt };
}

// --- Capas das recomendações (busca pública da loja, sem chave) ---------------

type SearchItem = { id: number; name: string; tiny_image?: string };

async function withStoreArt(recs: AiReading["recommendations"]): Promise<AiReading["recommendations"]> {
  // 1) busca pública para achar o appid; 2) arte oficial pelo mesmo caminho do dossiê
  //    (os jogos novos usam URLs de arte com hash, então não dá para montar na mão).
  const withIds = await Promise.all(
    recs.map(async (r) => {
      try {
        const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(r.name)}&cc=BR&l=brazilian`;
        const res = await fetch(url, { signal: AbortSignal.timeout(6000), next: { revalidate: 86_400 } });
        if (!res.ok) return r;
        const items = ((await res.json()) as { items?: SearchItem[] }).items ?? [];
        const want = normalizeTitle(r.name);
        const hit = items.find((i) => normalizeTitle(i.name) === want) ?? items[0];
        return hit ? { ...r, appId: hit.id } : r;
      } catch {
        return r;
      }
    }),
  );
  const ids = withIds.map((r) => r.appId).filter((id): id is number => typeof id === "number");
  const meta = ids.length ? await getStoreMetadata(ids).catch(() => new Map()) : new Map();
  return withIds.map((r) => {
    const m = r.appId ? meta.get(r.appId) : undefined;
    return { ...r, image: m?.art?.header ?? m?.headerImage ?? null };
  });
}
