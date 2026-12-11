import { NextResponse } from "next/server";

// TEMPORÁRIO (branch de teste, nunca vai para main).
export const dynamic = "force-dynamic";

const WATCH = [1887840, 968950, 1102130, 3587610, 892970]; // Crab, Sifu, Florence, Dark Queen, Valheim

export async function GET() {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "sem chave" });
  const r = await fetch(`https://api.steampowered.com/IPlayerService/ClientGetLastPlayedTimes/v1/?key=${key}&min_last_played=0`, {
    cache: "no-store",
  });
  const games: { appid: number; playtime_forever: number; last_playtime: number; first_playtime: number }[] =
    (await r.json())?.response?.games ?? [];
  const own = await fetch(
    `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=76561198190091995&include_played_free_games=1`,
    { cache: "no-store" },
  ).then((x) => x.json());
  const owned = new Set<number>((own?.response?.games ?? []).map((g: { appid: number }) => g.appid));
  const notOwned = games.filter((g) => !owned.has(g.appid) && g.playtime_forever > 0);
  return NextResponse.json(
    {
      total: games.length,
      played: games.filter((g) => g.playtime_forever > 0).length,
      watch: WATCH.map((id) => games.find((g) => g.appid === id) ?? { appid: id, missing: true }),
      notOwnedPlayed: notOwned.length,
      notOwnedSample: notOwned.slice(0, 40).map((g) => [g.appid, g.playtime_forever]),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
