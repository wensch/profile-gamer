import { NextResponse } from "next/server";

// TEMPORÁRIO (branch de teste, nunca vai para main): testa se a Steam devolve horas de um
// jogo da Família Steam com a chave do site. Fixo no perfil wensch + Another Crab's Treasure.
export const dynamic = "force-dynamic";

const STEAM_ID = "76561198190091995";
const APPS = [1887840, 892970]; // família, e um jogo da própria conta (Valheim) para comparar

export async function GET() {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "sem chave" });
  const out: Record<string, unknown> = {};
  const call = async (label: string, url: string) => {
    try {
      const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      const text = await r.text();
      out[label] = { status: r.status, body: text.slice(0, 1500) };
    } catch (e) {
      out[label] = { error: (e as Error).message };
    }
  };
  const base = "https://api.steampowered.com";
  for (const app of APPS) {
    await call(`single_${app}`, `${base}/IPlayerService/GetSingleGamePlaytime/v1/?key=${key}&steamid=${STEAM_ID}&appid=${app}`);
    await call(
      `single_json_${app}`,
      `${base}/IPlayerService/GetSingleGamePlaytime/v1/?key=${key}&input_json=${encodeURIComponent(JSON.stringify({ steamid: STEAM_ID, appid: app }))}`,
    );
    await call(
      `owned_filter_${app}`,
      `${base}/IPlayerService/GetOwnedGames/v1/?key=${key}&input_json=${encodeURIComponent(
        JSON.stringify({ steamid: STEAM_ID, include_played_free_games: true, include_free_sub: true, skip_unvetted_apps: false, appids_filter: [app] }),
      )}`,
    );
  }
  await call("recent", `${base}/IPlayerService/GetRecentlyPlayedGames/v1/?key=${key}&steamid=${STEAM_ID}&count=0`);
  await call("last_played", `${base}/IPlayerService/ClientGetLastPlayedTimes/v1/?key=${key}&min_last_played=0`);
  await call("stats_family", `${base}/ISteamUserStats/GetUserStatsForGame/v2/?key=${key}&steamid=${STEAM_ID}&appid=1887840`);
  return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
}
