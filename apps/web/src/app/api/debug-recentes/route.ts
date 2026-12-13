import { NextResponse } from "next/server";

// TEMPORÁRIO (branch de teste, nunca vai para main): GetRecentlyPlayedGames inclui jogos da família?
export const dynamic = "force-dynamic";

const STEAM_ID = "76561198190091995";

export async function GET() {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "sem chave" });
  const base = "https://api.steampowered.com/IPlayerService";
  const get = (u: string) => fetch(u, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
  const [recent, owner, owned] = await Promise.all([
    get(`${base}/GetRecentlyPlayedGames/v1/?key=${key}&steamid=${STEAM_ID}&count=0`),
    get(`${base}/ClientGetLastPlayedTimes/v1/?key=${key}&min_last_played=${Math.floor(Date.now() / 1000) - 14 * 86400}`),
    get(`${base}/GetOwnedGames/v1/?key=${key}&steamid=${STEAM_ID}&include_played_free_games=1`),
  ]);
  const ownedIds = new Set<number>((owned?.response?.games ?? []).map((g: { appid: number }) => g.appid));
  type G = { appid: number; name?: string; playtime_forever: number; playtime_2weeks?: number };
  return NextResponse.json(
    {
      recentlyPlayed: (recent?.response?.games ?? []).map((g: G) => ({
        appid: g.appid,
        name: g.name,
        total: g.playtime_forever,
        twoWeeks: g.playtime_2weeks,
        naConta: ownedIds.has(g.appid),
      })),
      donoDaChaveUltimas2Semanas: (owner?.response?.games ?? []).map((g: G) => ({
        appid: g.appid,
        total: g.playtime_forever,
        naConta: ownedIds.has(g.appid),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
