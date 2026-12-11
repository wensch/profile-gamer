import "server-only";
import { aiConfigured, botClient } from "@/lib/ai";

// Jogos da Família Steam.
// A chave de API do site não enxerga a biblioteca da família. A própria pessoa cola o
// `webapi_token` da sessão dela na Steam; o servidor usa o token UMA vez para ler a lista
// (com o tempo de jogo dela em cada jogo) e descarta. Nunca guardamos nem registramos o token:
// no Supabase fica só o resultado. API não documentada da Steam (IFamilyGroupsService).

const TABLE = "profile_gamer_family_games";
const API = "https://api.steampowered.com";
const MAX_GAMES = 300;

export type FamilyGame = { appId: number; name: string; minutes: number; lastPlayed: number | null };

export type FamilyErrorCode = "BAD_TOKEN" | "WRONG_ACCOUNT" | "EXPIRED" | "NO_FAMILY" | "UNAVAILABLE" | "RATE_LIMITED";

export class FamilyError extends Error {
  constructor(
    public code: FamilyErrorCode,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "FamilyError";
  }
}

export function familyConfigured(): boolean {
  return aiConfigured() && Boolean(process.env.STEAM_API_KEY?.trim());
}

/** O token é um JWT cujo `sub` é o SteamID64 da conta. Só lemos o conteúdo; quem valida é a Steam. */
function tokenClaims(token: string): { sub: string; exp: number | null } {
  const parts = token.split(".");
  if (parts.length !== 3 || token.length > 4096) throw badToken();
  try {
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (typeof claims?.sub !== "string" || !/^\d{17}$/.test(claims.sub)) throw badToken();
    return { sub: claims.sub, exp: typeof claims.exp === "number" ? claims.exp : null };
  } catch (e) {
    if (e instanceof FamilyError) throw e;
    throw badToken();
  }
}

function badToken() {
  return new FamilyError(
    "BAD_TOKEN",
    'Isso não parece o token. Copie só o valor de "webapi_token" (começa com "eyJ"), sem aspas.',
  );
}

/** Chamada com o token da pessoa: sem cache nenhum (o token vai na URL só até a Steam). */
async function withToken(path: string, params: Record<string, string>): Promise<any> {
  const url = `${API}/${path}/?${new URLSearchParams(params)}`;
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new FamilyError("UNAVAILABLE", "Não deu para falar com a Steam agora. Tente de novo.", 502);
  }
  if (res.status === 401 || res.status === 403) {
    throw new FamilyError("EXPIRED", "A Steam recusou o token (ele vale ~24 h). Pegue um novo e tente de novo.", 401);
  }
  if (res.status === 429) throw new FamilyError("RATE_LIMITED", "A Steam pediu uma pausa. Tente em alguns minutos.", 429);
  if (!res.ok) throw new FamilyError("UNAVAILABLE", `A Steam respondeu ${res.status}. Tente de novo mais tarde.`, 502);
  return (await res.json())?.response ?? {};
}

/** Minutos de cada jogo da própria conta (chave do site), para conferir a unidade do tempo. */
async function ownMinutes(steamId: string): Promise<Map<number, number>> {
  const key = process.env.STEAM_API_KEY!.trim();
  const res = await fetch(
    `${API}/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=${steamId}&include_played_free_games=1`,
    { cache: "no-store", signal: AbortSignal.timeout(15_000) },
  ).catch(() => null);
  const games: { appid: number; playtime_forever: number }[] = res?.ok ? ((await res.json())?.response?.games ?? []) : [];
  return new Map(games.map((g) => [g.appid, g.playtime_forever]));
}

/**
 * `rt_playtime` não é documentado. Comparamos com os jogos da própria conta (que vêm na mesma
 * lista) para saber se está em minutos (como em GetOwnedGames) ou em segundos.
 */
function playtimeDivisor(apps: any[], own: Map<number, number>): number {
  const ratios = apps
    .map((a) => {
      const mine = own.get(a.appid);
      return mine && mine > 30 && a.rt_playtime > 0 ? a.rt_playtime / mine : null;
    })
    .filter((r): r is number => r != null)
    .sort((x, y) => x - y);
  if (!ratios.length) return 1;
  const median = ratios[Math.floor(ratios.length / 2)];
  return median > 20 ? 60 : 1;
}

/** Importa os jogos da família de `steamId` usando o token da própria pessoa. Devolve a lista salva. */
export async function importFamily(steamId: string, token: string): Promise<FamilyGame[]> {
  const claims = tokenClaims(token.trim());
  if (claims.sub !== steamId) {
    throw new FamilyError("WRONG_ACCOUNT", "Esse token é de outra conta Steam. Entre na Steam com a conta deste dossiê.", 403);
  }
  if (claims.exp && claims.exp * 1000 < Date.now()) {
    throw new FamilyError("EXPIRED", "Esse token já venceu (vale ~24 h). Pegue um novo e tente de novo.", 401);
  }

  const fam = await withToken("IFamilyGroupsService/GetFamilyGroupForUser/v1", {
    access_token: token.trim(),
    steamid: steamId,
  });
  const groupId = fam?.family_groupid;
  if (!groupId || fam?.is_not_member_of_any_group) {
    throw new FamilyError("NO_FAMILY", "Esta conta não está em nenhuma Família Steam.", 404);
  }

  const [lib, own] = await Promise.all([
    withToken("IFamilyGroupsService/GetSharedLibraryApps/v1", {
      access_token: token.trim(),
      family_groupid: String(groupId),
      steamid: steamId,
      include_own: "true",
      include_excluded: "true",
      include_free: "true",
      include_non_games: "false",
    }),
    ownMinutes(steamId),
  ]);
  const apps: any[] = Array.isArray(lib?.apps) ? lib.apps : [];
  const div = playtimeDivisor(apps, own);

  // Só o que a pessoa jogou e não tem na própria conta.
  const games: FamilyGame[] = apps
    .filter((a) => Number.isInteger(a?.appid) && !(a.owner_steamids ?? []).map(String).includes(steamId))
    .filter((a) => !own.has(a.appid))
    .map((a) => ({
      appId: a.appid as number,
      name: String(a.name ?? `App ${a.appid}`).slice(0, 200),
      minutes: Math.round((Number(a.rt_playtime) || 0) / div),
      lastPlayed: Number(a.rt_last_played) || null,
    }))
    .filter((g) => g.minutes > 0 || g.lastPlayed)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, MAX_GAMES);

  const client = await botClient();
  const { error } = await client
    .from(TABLE)
    .upsert({ steam_id: steamId, games, updated_at: new Date().toISOString() }, { onConflict: "owner_id,steam_id" });
  if (error) {
    console.error("profile-gamer: gravação dos jogos da família falhou", error.message);
    throw new FamilyError("UNAVAILABLE", "Não deu para salvar agora. Tente de novo.", 502);
  }
  return games;
}

/** Apaga os jogos da família salvos. Também exige o token da própria conta. */
export async function removeFamily(steamId: string, token: string): Promise<void> {
  const claims = tokenClaims(token.trim());
  if (claims.sub !== steamId) {
    throw new FamilyError("WRONG_ACCOUNT", "Esse token é de outra conta Steam. Entre na Steam com a conta deste dossiê.", 403);
  }
  // Confirma com a Steam que o token é válido (não basta o conteúdo do JWT).
  await withToken("IFamilyGroupsService/GetFamilyGroupForUser/v1", { access_token: token.trim(), steamid: steamId });
  const client = await botClient();
  const { error } = await client.from(TABLE).delete().eq("steam_id", steamId);
  if (error) throw new FamilyError("UNAVAILABLE", "Não deu para remover agora. Tente de novo.", 502);
}

/** Jogos da família salvos para o perfil (vazio se não houver, ou se algo falhar). */
export async function getFamilyGames(steamId: string): Promise<FamilyGame[]> {
  if (!aiConfigured()) return [];
  try {
    const client = await botClient();
    const { data, error } = await Promise.race([
      client.from(TABLE).select("games").eq("steam_id", steamId).maybeSingle<{ games: FamilyGame[] }>(),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000)),
    ]);
    if (error || !Array.isArray(data?.games)) return [];
    return data.games.filter((g) => Number.isInteger(g?.appId)).slice(0, MAX_GAMES);
  } catch {
    return [];
  }
}
