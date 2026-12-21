// Camada de serviços da Steam. SÓ roda no servidor (API routes e Server Components):
// a STEAM_API_KEY nunca vai para o navegador.
import "server-only";
import {
  analyzeProfile,
  type GameArt,
  isSteamId64,
  parseSteamInput,
  type Achievements,
  type BlockStatus,
  type Dossier,
  type LibraryGame,
  type PlayerProfile,
  type RawProfileData,
  type WishlistItem,
} from "@app/core/steam";
import { buildDemoProfile } from "@app/core/steam/demo";
import { headers } from "next/headers";
import { loadFamilySeen, saveFamilySeen } from "./familySeen";

const API = "https://api.steampowered.com";
const COMMUNITY = "https://steamcommunity.com";
const STORE = "https://store.steampowered.com";
const ASSETS = "https://shared.akamai.steamstatic.com/store_item_assets/";

const CACHE_TTL_MS = 15 * 60 * 1000;
const FETCH_TIMEOUT_MS = 12_000;
const STORE_BATCH = 100;
// Conquistas: uma chamada por jogo com estatísticas. 500 cobre quase toda biblioteca real sem estourar o tempo.
const MAX_ACHIEVEMENT_GAMES = 500;
/** Prazo do bloco de conquistas inteiro: o que não couber fica "não lido" (a função tem 60 s). */
const ACHIEVEMENTS_BUDGET_MS = 30_000;
const MAX_APPDETAILS_FALLBACK = 25;

// ----------------------------------------------------------------------------
// Erros

export type SteamErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "PRIVATE_PROFILE"
  | "NO_API_KEY"
  | "RATE_LIMITED"
  | "TOO_MANY"
  | "UPSTREAM";

export class SteamError extends Error {
  constructor(
    public code: SteamErrorCode,
    message: string,
    public status = 502,
    /** Código HTTP que a própria Steam devolveu (quando houve resposta). */
    public upstreamStatus?: number,
  ) {
    super(message);
    this.name = "SteamError";
  }
}

// ----------------------------------------------------------------------------
// Infra: chave, fetch com timeout, cache em memória, concorrência

function apiKey(): string | null {
  const k = process.env.STEAM_API_KEY?.trim();
  return k ? k : null;
}

export function hasApiKey(): boolean {
  return apiKey() !== null;
}

async function steamFetch(url: string, as: "json" | "text" = "json"): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "Accept-Language": "pt-BR,pt;q=0.9", "User-Agent": "profile-gamer/1.0" },
      next: { revalidate: CACHE_TTL_MS / 1000 },
    });
  } catch (e) {
    throw new SteamError("UPSTREAM", `Falha de rede ao falar com a Steam (${(e as Error).message}).`);
  }
  if (res.status === 429) throw new SteamError("RATE_LIMITED", "A Steam limitou as requisições. Tente em alguns minutos.", 429);
  if (res.status === 401 || res.status === 403) {
    // 401/403 em endpoints de jogador = perfil privado (ou chave inválida).
    throw new SteamError("PRIVATE_PROFILE", "Acesso negado pela Steam.", 403);
  }
  if (!res.ok) throw new SteamError("UPSTREAM", `A Steam respondeu ${res.status}.`, 502, res.status);
  return as === "json" ? res.json() : res.text();
}

type CacheEntry<T> = { at: number; value: Promise<T> };
const cache = new Map<string, CacheEntry<unknown>>();

function cached<T>(key: string, fn: () => Promise<T>, ttl = CACHE_TTL_MS): Promise<T> {
  const hit = cache.get(key) as CacheEntry<T> | undefined;
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const value = fn();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key)); // não guarda falhas
  // Limite alto: um perfil sozinho gera até ~500 entradas de conquistas, e o dossiê (raw:) não
  // pode ser expulso pela própria coleta. Cada entrada é pequena.
  if (cache.size > 5000) cache.delete(cache.keys().next().value!);
  return value;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** O mesmo avatar é servido por vários CDNs; usamos um só. */
const normalizeAvatar = (url: string | null | undefined) =>
  url ? url.replace(/^https:\/\/avatars\.(fastly|akamai|cloudflare)\.steamstatic\.com\//, "https://avatars.steamstatic.com/") : null;

const xmlTag = (xml: string, tag: string) =>
  xml.match(new RegExp(`<${tag}>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</${tag}>`))?.[1]?.trim() ?? null;

// ----------------------------------------------------------------------------
// 1. Resolução de ID

export async function resolveSteamId(input: string): Promise<string> {
  const parsed = parseSteamInput(input);
  if (!parsed || parsed.kind === "demo") {
    throw new SteamError("INVALID_INPUT", "Cole um SteamID64, um apelido ou o link do perfil Steam.", 400);
  }
  if (parsed.kind === "id64") return parsed.value;
  const vanity = parsed.value;

  return cached(`vanity:${vanity.toLowerCase()}`, async () => {
    const key = apiKey();
    if (key) {
      const data = await steamFetch(
        `${API}/ISteamUser/ResolveVanityURL/v1/?key=${key}&vanityurl=${encodeURIComponent(vanity)}`,
      );
      if (data?.response?.success === 1 && isSteamId64(data.response.steamid)) return data.response.steamid as string;
      throw new SteamError("NOT_FOUND", `Não encontramos o perfil "${vanity}".`, 404);
    }
    // Sem chave: XML público do perfil.
    const xml: string = await steamFetch(`${COMMUNITY}/id/${encodeURIComponent(vanity)}/?xml=1`, "text");
    const id = xmlTag(xml, "steamID64");
    if (id && isSteamId64(id)) return id;
    throw new SteamError("NOT_FOUND", `Não encontramos o perfil "${vanity}".`, 404);
  });
}

// ----------------------------------------------------------------------------
// 2. Perfil

export async function getPlayerProfile(steamId: string): Promise<PlayerProfile & { isPublic: boolean }> {
  return cached(`profile:${steamId}`, async () => {
    const key = apiKey();
    if (key) {
      const data = await steamFetch(`${API}/ISteamUser/GetPlayerSummaries/v2/?key=${key}&steamids=${steamId}`);
      const p = data?.response?.players?.[0];
      if (!p) throw new SteamError("NOT_FOUND", "Perfil Steam não encontrado.", 404);
      const vanity = String(p.profileurl ?? "").match(/\/id\/([^/]+)/)?.[1] ?? null;
      return {
        steamId,
        personaName: p.personaname ?? steamId,
        avatarUrl: normalizeAvatar(p.avatarfull),
        profileUrl: p.profileurl ?? `${COMMUNITY}/profiles/${steamId}`,
        vanity,
        countryCode: p.loccountrycode ?? null,
        createdAt: p.timecreated ?? null,
        memberSince: null,
        location: null,
        isPublic: p.communityvisibilitystate === 3,
      };
    }
    const xml: string = await steamFetch(`${COMMUNITY}/profiles/${steamId}/?xml=1`, "text");
    if (/<error>/i.test(xml) || !xmlTag(xml, "steamID64")) {
      throw new SteamError("NOT_FOUND", "Perfil Steam não encontrado.", 404);
    }
    const vanity = xmlTag(xml, "customURL");
    return {
      steamId,
      personaName: xmlTag(xml, "steamID") ?? steamId,
      avatarUrl: normalizeAvatar(xmlTag(xml, "avatarFull")),
      profileUrl: vanity ? `${COMMUNITY}/id/${vanity}` : `${COMMUNITY}/profiles/${steamId}`,
      vanity: vanity || null,
      countryCode: null,
      createdAt: null,
      memberSince: xmlTag(xml, "memberSince"),
      location: xmlTag(xml, "location"),
      isPublic: xmlTag(xml, "privacyState") === "public",
    };
  });
}

// ----------------------------------------------------------------------------
// 3. Metadados da loja em lote (IStoreBrowseService/GetItems)

interface StoreMeta {
  appId: number;
  name: string | null;
  isFree: boolean;
  priceCents: number | null;
  originalPriceCents: number | null;
  discountPct: number;
  released: boolean;
  releaseLabel: string | null;
  tagIds: number[];
  reviewPercent: number | null;
  reviewCount: number | null;
  headerImage: string | null;
  art: GameArt | null;
}

async function getTagNames(): Promise<Map<number, string>> {
  return cached(
    "taglist",
    async () => {
      const key = apiKey();
      const data = await steamFetch(
        `${API}/IStoreService/GetTagList/v1/?language=english${key ? `&key=${key}` : ""}`,
      ).catch(() => null);
      const tags: { tagid: number; name: string }[] = data?.response?.tags ?? [];
      return new Map(tags.map((t) => [t.tagid, t.name]));
    },
    24 * 60 * 60 * 1000,
  );
}

function parseStoreItem(it: any): StoreMeta | null {
  if (!it?.appid) return null;
  const opt = it.best_purchase_option ?? it.purchase_options?.[0] ?? null;
  const release = it.release ?? {};
  const comingSoon = !!release.is_coming_soon;
  const assets = it.assets ?? {};
  const asset = (file?: string) =>
    assets.asset_url_format && file ? ASSETS + String(assets.asset_url_format).replace("${FILENAME}", file) : null;
  const header = asset(assets.header);
  const art: GameArt = {
    header,
    // 300x450 basta: a capa aparece a no máximo ~112 px (a 2x pesava 3x mais).
    capsule: asset(assets.library_capsule ?? assets.library_capsule_2x),
    hero: asset(assets.library_hero ?? assets.hero_capsule),
  };
  const finalCents = opt?.final_price_in_cents != null ? Number(opt.final_price_in_cents) : null;
  const tagIds: number[] = Array.isArray(it.tags)
    ? [...it.tags].sort((a: any, b: any) => (b.weight ?? 0) - (a.weight ?? 0)).map((t: any) => t.tagid)
    : Array.isArray(it.tagids)
      ? it.tagids
      : [];
  return {
    appId: it.appid,
    name: it.name ?? null,
    isFree: !!it.is_free,
    priceCents: it.is_free ? 0 : finalCents,
    originalPriceCents: opt?.original_price_in_cents != null ? Number(opt.original_price_in_cents) : finalCents,
    discountPct: Number(opt?.discount_pct ?? 0),
    released: !comingSoon && (it.is_free || finalCents != null || !!release.steam_release_date),
    releaseLabel: comingSoon ? (release.coming_soon_display ?? "Em breve") : null,
    tagIds,
    reviewPercent: it.reviews?.summary_filtered?.percent_positive ?? null,
    reviewCount: it.reviews?.summary_filtered?.review_count ?? null,
    headerImage: header,
    art,
  };
}

async function getStoreItemsBatch(appIds: number[]): Promise<StoreMeta[]> {
  const payload = {
    ids: appIds.map((appid) => ({ appid })),
    context: { language: "brazilian", country_code: "BR", steam_realm: 1 },
    data_request: {
      include_assets: true,
      include_release: true,
      include_all_purchase_options: true,
      include_tag_count: 12,
      include_reviews: true,
      include_basic_info: false,
    },
  };
  const url = `${API}/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(JSON.stringify(payload))}`;
  const data = await steamFetch(url);
  return ((data?.response?.store_items ?? []) as any[]).map(parseStoreItem).filter(Boolean) as StoreMeta[];
}

/** Fallback lento para itens que o GetItems não devolveu (removidos da loja etc.). */
async function getAppDetails(appId: number): Promise<StoreMeta | null> {
  const data = await steamFetch(`${STORE}/api/appdetails?appids=${appId}&cc=br&l=brazilian`).catch(() => null);
  const entry = data?.[appId];
  if (!entry?.success) return null;
  const d = entry.data;
  return {
    appId,
    name: d.name ?? null,
    isFree: !!d.is_free,
    priceCents: d.is_free ? 0 : (d.price_overview?.final ?? null),
    originalPriceCents: d.price_overview?.initial ?? null,
    discountPct: d.price_overview?.discount_percent ?? 0,
    released: !d.release_date?.coming_soon,
    releaseLabel: d.release_date?.coming_soon ? (d.release_date?.date ?? "Em breve") : null,
    tagIds: [],
    reviewPercent: null,
    reviewCount: null,
    headerImage: d.header_image ?? null,
    art: { header: d.header_image ?? null, capsule: null, hero: null },
  };
}

export async function getStoreMetadata(appIds: number[]): Promise<Map<number, StoreMeta>> {
  const unique = [...new Set(appIds)];
  const out = new Map<number, StoreMeta>();
  const batches = chunk(unique, STORE_BATCH);
  const results = await mapLimit(batches, 3, (b) =>
    cached(`items:${b.join(",")}`, () => getStoreItemsBatch(b)).catch(() => [] as StoreMeta[]),
  );
  for (const list of results) for (const m of list) out.set(m.appId, m);

  const missing = unique.filter((id) => !out.get(id)?.name).slice(0, MAX_APPDETAILS_FALLBACK);
  const fallback = await mapLimit(missing, 4, (id) => cached(`appdetails:${id}`, () => getAppDetails(id)));
  for (const m of fallback) if (m) out.set(m.appId, m);
  return out;
}

// ----------------------------------------------------------------------------
// 4. Wishlist (IWishlistService — não exige chave)

export async function getWishlist(steamId: string): Promise<{ status: BlockStatus; items: WishlistItem[] }> {
  const key = apiKey();
  let data: any;
  try {
    data = await steamFetch(`${API}/IWishlistService/GetWishlist/v1/?steamid=${steamId}${key ? `&key=${key}` : ""}`);
  } catch (e) {
    if (e instanceof SteamError && e.code === "PRIVATE_PROFILE") return { status: "private", items: [] };
    throw e;
  }
  const raw: { appid: number; priority: number; date_added: number }[] = data?.response?.items ?? [];
  if (!raw.length) return { status: data?.response && "items" in data.response ? "empty" : "private", items: [] };

  const [meta, tagNames] = await Promise.all([getStoreMetadata(raw.map((r) => r.appid)), getTagNames()]);
  // A Steam usa priority 0 para itens sem ordem definida: vão para o fim.
  const sorted = [...raw].sort((a, b) => (a.priority || 1e9) - (b.priority || 1e9) || a.date_added - b.date_added);
  const items = sorted.map((r, i): WishlistItem => {
    const m = meta.get(r.appid);
    return {
      appId: r.appid,
      name: m?.name ?? `App ${r.appid}`,
      priority: i + 1,
      dateAdded: r.date_added ?? null,
      priceCents: m?.priceCents ?? null,
      originalPriceCents: m?.originalPriceCents ?? null,
      discountPct: m?.discountPct ?? 0,
      isFree: m?.isFree ?? false,
      released: m?.released ?? false,
      releaseLabel: m?.releaseLabel ?? (m?.priceCents == null ? "Sem preço / Não lançado" : null),
      tags: (m?.tagIds ?? []).map((id) => tagNames.get(id)).filter(Boolean) as string[],
      reviewPercent: m?.reviewPercent ?? null,
      reviewCount: m?.reviewCount ?? null,
      headerImage: m?.headerImage ?? null,
      art: m?.art ?? null,
    };
  });
  return { status: "ok", items };
}

// ----------------------------------------------------------------------------
// 5. Biblioteca + conquistas (IPlayerService — exige chave)

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Conquistas de um jogo. `null` = o jogo não tem conquistas (a Steam responde 400);
 * `undefined` = não deu para ler agora (prazo, limite da Steam): conta como dossiê parcial.
 * Falha passageira (limite 429, timeout, 5xx) é tentada de novo e NÃO fica no cache:
 * antes ela virava "sem conquistas" e sumia platina do perfil.
 */
/**
 * Jogos cuja leitura de conquistas falhou de novo e de novo (a Steam responde erro sempre para
 * aquele app). Depois de ACH_STRIKES falhas em ACH_STRIKE_MS, o jogo passa a contar como "sem
 * conquistas": senão um único app quebrado deixava o perfil parcial (sem cache) para sempre.
 * Prazo estourado e limite 429 não contam: esses são passageiros de verdade.
 */
const achStrikes = new Map<string, { n: number; at: number; last: number }>();
const ACH_STRIKES = 2;
const ACH_STRIKE_MS = 6 * 60 * 60 * 1000;
const ACH_STRIKE_GAP = 5 * 60 * 1000;

function gaveUp(k: string): boolean {
  const s = achStrikes.get(k);
  if (s && Date.now() - s.at > ACH_STRIKE_MS) achStrikes.delete(k);
  return (achStrikes.get(k)?.n ?? 0) >= ACH_STRIKES;
}

async function getAchievements(
  steamId: string,
  appId: number,
  key: string,
  deadline: number,
): Promise<Achievements | null | undefined> {
  if (Date.now() > deadline) return undefined;
  const strikeKey = `${steamId}:${appId}`;
  if (gaveUp(strikeKey)) return null;
  try {
    return await cached(`ach:${steamId}:${appId}`, async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          const data = await steamFetch(
            `${API}/ISteamUserStats/GetPlayerAchievements/v1/?key=${key}&steamid=${steamId}&appid=${appId}`,
          );
          const list: { achieved: number }[] | undefined = data?.playerstats?.achievements;
          if (!list?.length) return null;
          return { unlocked: list.filter((a) => a.achieved === 1).length, total: list.length };
        } catch (e) {
          const definitive = e instanceof SteamError && (e.upstreamStatus === 400 || e.code === "PRIVATE_PROFILE");
          if (definitive) return null;
          if (attempt >= 2 || Date.now() > deadline) throw e;
          await sleep(700 * (attempt + 1) + Math.random() * 300);
        }
      }
    });
  } catch (e) {
    const passageira = Date.now() > deadline || (e instanceof SteamError && e.code === "RATE_LIMITED");
    if (!passageira) {
      // Só conta de novo depois de ACH_STRIKE_GAP: uma instabilidade curta da Steam (várias
      // visitas no mesmo minuto) não basta para dar o jogo como "sem conquistas".
      const prev = achStrikes.get(strikeKey);
      if (!prev || Date.now() - prev.last >= ACH_STRIKE_GAP) {
        achStrikes.set(strikeKey, { n: (prev?.n ?? 0) + 1, at: prev?.at ?? Date.now(), last: Date.now() });
      }
      if (achStrikes.size > 2000) achStrikes.delete(achStrikes.keys().next().value!);
      if (gaveUp(strikeKey)) return null;
    }
    return undefined; // desiste deste jogo nesta visita (falha não fica no cache)
  }
}

export async function getLibrary(
  steamId: string,
): Promise<{ status: BlockStatus; games: LibraryGame[]; achievementsUnread?: number }> {
  const key = apiKey();
  if (!key) return { status: "no_api_key", games: [] };

  const data = await steamFetch(
    `${API}/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=${steamId}&include_appinfo=1&include_played_free_games=1`,
  ).catch((e) => {
    if (e instanceof SteamError && e.code === "PRIVATE_PROFILE") return null;
    throw e;
  });
  const owned: any[] | undefined = data?.response?.games;
  // Perfil com "Detalhes dos jogos" privado responde {} sem lista.
  if (!owned) return { status: "private", games: [] };
  if (!owned.length) return { status: "empty", games: [] };

  // Candidatos: jogos com estatísticas na comunidade (têm conquistas), mesmo com 0 min
  // registrados (tempo antigo/não gravado). Sem a flag, vale quem foi jogado. Mais horas primeiro.
  const candidates = owned
    .filter((g) => (g.has_community_visible_stats ?? g.playtime_forever > 0) === true)
    .sort((a, b) => b.playtime_forever - a.playtime_forever)
    .slice(0, MAX_ACHIEVEMENT_GAMES);
  const deadline = Date.now() + ACHIEVEMENTS_BUDGET_MS;
  const [meta, tagNames, achList] = await Promise.all([
    getStoreMetadata(owned.map((g) => g.appid)),
    getTagNames(),
    mapLimit(candidates, 10, (g) => getAchievements(steamId, g.appid, key, deadline)),
  ]);
  const ach = new Map(candidates.map((g, i) => [g.appid as number, achList[i]]));
  const achievementsUnread = achList.filter((a) => a === undefined).length;

  const games = owned.map((g): LibraryGame => {
    const m = meta.get(g.appid);
    return {
      appId: g.appid,
      name: g.name ?? m?.name ?? `App ${g.appid}`,
      minutes: g.playtime_forever ?? 0,
      minutesRecent: g.playtime_2weeks ?? 0,
      lastPlayed: g.rtime_last_played || null,
      achievements: ach.get(g.appid) ?? null,
      tags: (m?.tagIds ?? []).map((id) => tagNames.get(id)).filter(Boolean) as string[],
      reviewPercent: m?.reviewPercent ?? null,
      reviewCount: m?.reviewCount ?? null,
      headerImage: m?.headerImage ?? `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/header.jpg`,
      art: m?.art ?? null,
    };
  });
  return { status: "ok", games, achievementsUnread };
}

// ----------------------------------------------------------------------------
// 6. Orquestração: dossiê completo

/**
 * Demo: persona fictícia com números fixos; capas, tags e notas dos jogos são buscadas
 * ao vivo na Steam (sem chave). Sem rede, cai no demo puro.
 */
async function getEnrichedDemo(): Promise<RawProfileData> {
  return cached(
    "demo:exemplo",
    async () => {
      const demo = buildDemoProfile();
      try {
        const ids = [...demo.library, ...demo.wishlist].map((g) => g.appId).filter((id): id is number => id != null);
        const [meta, tagNames] = await Promise.all([getStoreMetadata(ids), getTagNames()]);
        const enrich = <T extends LibraryGame | WishlistItem>(g: T): T => {
          const m = g.appId != null ? meta.get(g.appId) : undefined;
          if (!m) return g;
          return {
            ...g,
            tags: m.tagIds.map((id) => tagNames.get(id)).filter(Boolean) as string[],
            reviewPercent: m.reviewPercent,
            reviewCount: m.reviewCount,
            headerImage: m.headerImage,
            art: m.art,
          };
        };
        return {
          ...demo,
          library: demo.library.map(enrich),
          wishlist: demo.wishlist.map(enrich),
        };
      } catch {
        return demo;
      }
    },
    6 * 60 * 60 * 1000,
  );
}

// Limite por IP para coletas novas na Steam (cada uma custa centenas de chamadas da cota da
// STEAM_API_KEY). Rever um perfil que já está no cache não conta, nem perfil privado ou
// inexistente (só é cobrado depois que a Steam devolve o perfil). Fica na memória da instância:
// não é à prova de quem troca de IP, mas segura quem gera dezenas de dossiês seguidos.
// IPv6 conta por rede /64 (um aparelho costuma ter vários endereços dela).
const STEAM_IP_HOURLY = 20;
const steamHits = new Map<string, number[]>();

async function steamBudgetKey(): Promise<string> {
  let ip = "";
  try {
    ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]?.trim() ?? "";
  } catch {
    return ""; // fora de uma requisição (ex.: build)
  }
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

function recentHits(key: string): number[] {
  const now = Date.now();
  return (steamHits.get(key) ?? []).filter((t) => now - t < 3_600_000);
}

function checkSteamBudget(key: string) {
  if (key && recentHits(key).length >= STEAM_IP_HOURLY) {
    throw new SteamError("TOO_MANY", "Muitos perfis novos em pouco tempo. Tente de novo daqui a pouco.", 429);
  }
}

function chargeSteamBudget(key: string) {
  if (!key) return;
  const hits = recentHits(key);
  hits.push(Date.now());
  steamHits.delete(key); // reinsere no fim: o Map fica em ordem de uso
  steamHits.set(key, hits);
  // Lotou: descarta os mais antigos (em vez de zerar o limite de todo mundo).
  while (steamHits.size > 5000) steamHits.delete(steamHits.keys().next().value!);
}

export async function getRawProfile(input: string): Promise<RawProfileData> {
  const parsed = parseSteamInput(input);
  if (parsed?.kind === "demo") return getEnrichedDemo();

  const steamId = await resolveSteamId(input);
  return cached(`raw:${steamId}`, async () => {
    const budget = await steamBudgetKey();
    checkSteamBudget(budget);
    const profile = await getPlayerProfile(steamId);
    chargeSteamBudget(budget);
    const warnings: string[] = [];

    const [lib, wish] = await Promise.all([
      getLibrary(steamId).catch((e) => {
        warnings.push(`Biblioteca indisponível: ${(e as Error).message}`);
        return { status: "error" as BlockStatus, games: [] as LibraryGame[], achievementsUnread: 0 };
      }),
      getWishlist(steamId).catch((e) => {
        warnings.push(`Wishlist indisponível: ${(e as Error).message}`);
        return { status: "error" as BlockStatus, items: [] as WishlistItem[] };
      }),
    ]);

    if (!profile.isPublic && lib.status !== "ok" && wish.status !== "ok") {
      throw new SteamError("PRIVATE_PROFILE", "Este perfil (ou os detalhes de jogos) está privado.", 403);
    }
    if (lib.achievementsUnread) {
      warnings.push(
        `A Steam demorou e ${lib.achievementsUnread === 1 ? "1 jogo ficou" : `${lib.achievementsUnread} jogos ficaram`} sem conquistas lidas: a contagem de 100% pode estar incompleta. Recarregue em 1 minuto.`,
      );
      // Não segura um dossiê parcial por 15 min: a próxima visita tenta de novo.
      // Compara a entrada: se outra coleta (completa) entrou nesse meio tempo, ela fica.
      const mine = cache.get(`raw:${steamId}`);
      setTimeout(() => {
        if (cache.get(`raw:${steamId}`) === mine) cache.delete(`raw:${steamId}`);
      }, 60_000).unref?.();
    }
    if (lib.status === "no_api_key") {
      warnings.push("Biblioteca, horas e conquistas exigem a STEAM_API_KEY configurada no servidor.");
    }

    const { isPublic: _isPublic, ...cleanProfile } = profile;
    return {
      source: "steam",
      fetchedAt: new Date().toISOString(),
      profile: cleanProfile,
      library: lib.games,
      wishlist: wish.items,
      libraryStatus: lib.status,
      wishlistStatus: wish.status,
      warnings,
      partial: !!lib.achievementsUnread,
    } satisfies RawProfileData;
  });
}

// Uma página puxa o dossiê várias vezes (página, imagem de compartilhamento, IA). Os jogos da
// família (Steam + Supabase) são montados uma vez por perfil em cache, não a cada chamada.
const familyMerged = new WeakMap<RawProfileData, Promise<RawProfileData>>();

export async function getDossier(input: string): Promise<Dossier> {
  const raw = await getRawProfile(input);
  if (raw.source !== "steam") return analyzeProfile(raw);
  let merged = familyMerged.get(raw);
  if (!merged) {
    merged = withFamilyGames(raw);
    familyMerged.set(raw, merged);
  }
  const result = await merged;
  // Parcial só por causa dos jogos da família: não guarda, para tentar de novo na próxima visita.
  if (result.partial && !raw.partial) familyMerged.delete(raw);
  return analyzeProfile(result);
}

// ----------------------------------------------------------------------------
// 7. Jogos da Família Steam
//
// GetOwnedGames não lista o que a pessoa jogou pela biblioteca de outro membro da família.
// - Para qualquer perfil: GetRecentlyPlayedGames lista os jogados nas últimas 2 semanas,
//   inclusive os da família, com o total de horas.
// - Para a conta dona da STEAM_API_KEY: IPlayerService/ClientGetLastPlayedTimes lista todos
//   (com horas), mas o parâmetro steamid é ignorado. Conferimos que é ela comparando as horas
//   dos jogos que estão nos dois lugares.

type Played = { appid: number; playtime_forever: number; playtime_2weeks?: number; last_playtime?: number };

function keyOwnerPlayed(key: string): Promise<Played[]> {
  return cached("keyowner:played", async () => {
    const data = await steamFetch(`${API}/IPlayerService/ClientGetLastPlayedTimes/v1/?key=${key}&min_last_played=0`);
    const games: Played[] = data?.response?.games ?? [];
    return games.filter((g) => Number.isInteger(g?.appid) && g.playtime_forever > 0);
  });
}

function recentlyPlayed(steamId: string, key: string): Promise<Played[]> {
  return cached(`recent:${steamId}`, async () => {
    const data = await steamFetch(
      `${API}/IPlayerService/GetRecentlyPlayedGames/v1/?key=${key}&steamid=${steamId}&count=0`,
    );
    const games: Played[] = data?.response?.games ?? [];
    return games.filter((g) => Number.isInteger(g?.appid) && g.playtime_forever > 0);
  });
}

/** É a conta dona da chave? As horas dos jogos da própria biblioteca têm que bater. */
function isKeyOwner(library: LibraryGame[], played: Map<number, number>): boolean {
  const mine = library.filter((g) => g.appId != null && g.minutes >= 60);
  if (mine.length < 3) return false;
  const matches = mine.filter((g) => {
    const m = played.get(g.appId!);
    return m != null && Math.abs(m - g.minutes) <= Math.max(5, g.minutes * 0.01);
  }).length;
  return matches / mine.length >= 0.8;
}

async function withFamilyGames(raw: RawProfileData): Promise<RawProfileData> {
  const key = apiKey();
  if (!key || raw.libraryStatus !== "ok") return raw;
  try {
    const steamId = raw.profile.steamId;
    const [all, recent] = await Promise.all([
      keyOwnerPlayed(key).catch(() => [] as Played[]),
      recentlyPlayed(steamId, key).catch(() => [] as Played[]),
    ]);
    const complete = all.length > 0 && isKeyOwner(raw.library, new Map(all.map((g) => [g.appid, g.playtime_forever])));
    const twoWeeks = new Map(recent.map((g) => [g.appid, g.playtime_2weeks ?? 0]));

    const owned = new Set(raw.library.map((g) => g.appId));
    let extra: Played[];
    if (complete) {
      extra = all.filter((g) => !owned.has(g.appid));
    } else {
      // Os recentes vêm da Steam agora; os mais antigos, do que já guardamos deste perfil.
      const fresh = recent.filter((g) => !owned.has(g.appid));
      const seen = await loadFamilySeen(steamId);
      const freshIds = new Set(fresh.map((g) => g.appid));
      extra = [...fresh, ...seen.filter((g) => !owned.has(g.appid) && !freshIds.has(g.appid))];
      await saveFamilySeen(steamId, fresh);
    }
    extra = extra.slice(0, 300);
    const base = complete ? { ...raw, familyComplete: true } : raw;
    if (!extra.length) return base;
    const deadline = Date.now() + 12_000;
    const [meta, tagNames, ach] = await Promise.all([
      getStoreMetadata(extra.map((g) => g.appid)),
      getTagNames(),
      mapLimit(extra, 10, (g) => getAchievements(steamId, g.appid, key, deadline)),
    ]);
    const games = extra
      .map((g, i): LibraryGame | null => {
        const m = meta.get(g.appid);
        // Sem nome na loja (app removido, ferramenta, servidor dedicado): fica de fora.
        if (!m?.name) return null;
        return {
          appId: g.appid,
          name: m.name,
          minutes: g.playtime_forever,
          minutesRecent: twoWeeks.get(g.appid) ?? 0,
          lastPlayed: g.last_playtime || null,
          achievements: ach[i] ?? null,
          tags: m.tagIds.map((id) => tagNames.get(id)).filter(Boolean) as string[],
          reviewPercent: m.reviewPercent,
          reviewCount: m.reviewCount,
          headerImage: m.headerImage ?? `https://cdn.akamai.steamstatic.com/steam/apps/${g.appid}/header.jpg`,
          art: m.art,
          family: true,
        };
      })
      .filter((g): g is LibraryGame => g != null);
    if (!games.length) return base;
    // Conquistas que a Steam não respondeu a tempo: o dossiê sai marcado como parcial (sem
    // cache na CDN) e a próxima visita tenta de novo, em vez de sumir platina por 15 min.
    const unread = extra.some((g, i) => ach[i] === undefined && !!meta.get(g.appid)?.name);
    return { ...base, library: [...base.library, ...games], ...(unread ? { partial: true } : {}) };
  } catch {
    return raw;
  }
}

/** Converte qualquer erro em { status, body } para as API routes. */
export function toErrorResponse(e: unknown): { status: number; body: { error: SteamErrorCode; message: string } } {
  if (e instanceof SteamError) return { status: e.status, body: { error: e.code, message: e.message } };
  console.error(e);
  return { status: 500, body: { error: "UPSTREAM", message: "Erro inesperado ao montar o dossiê." } };
}
