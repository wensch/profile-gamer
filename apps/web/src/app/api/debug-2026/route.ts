// TEMPORÁRIO (só preview): jogos jogados em 2026 por um perfil, com conquistas desbloqueadas no ano.
import { NextResponse } from "next/server";

export const maxDuration = 60;
const API = "https://api.steampowered.com";
const END = /complete|finish|beat|ending|credits|final|story|chapter|epilogue|the end|escape|conclu|zer|fim/i;

export async function GET(req: Request) {
  if (process.env.VERCEL_ENV === "production") return new Response("not found", { status: 404 });
  const key = process.env.STEAM_API_KEY;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!key || !/^\d{17}$/.test(id)) return NextResponse.json({ error: "bad" }, { status: 400 });
  const y = Date.UTC(2026, 0, 1) / 1000;
  const owned = await fetch(`${API}/IPlayerService/GetOwnedGames/v1/?key=${key}&steamid=${id}&include_appinfo=1&include_played_free_games=1`, { cache: "no-store" }).then((r) => r.json());
  const recent = await fetch(`${API}/IPlayerService/GetRecentlyPlayedGames/v1/?key=${key}&steamid=${id}&count=0`, { cache: "no-store" }).then((r) => r.json());
  const games: any[] = (owned?.response?.games ?? []).filter((g: any) => g.rtime_last_played >= y && g.playtime_forever > 0);
  const out = [];
  for (const g of games) {
    let ach: any[] = [];
    try {
      const a = await fetch(`${API}/ISteamUserStats/GetPlayerAchievements/v1/?key=${key}&steamid=${id}&appid=${g.appid}&l=english`, { cache: "no-store" }).then((r) => r.json());
      ach = a?.playerstats?.achievements ?? [];
    } catch {}
    const got = ach.filter((x) => x.achieved === 1);
    const in26 = got.filter((x) => x.unlocktime >= y);
    out.push({
      appid: g.appid,
      name: g.name,
      hours: Math.round(g.playtime_forever / 6) / 10,
      last: new Date(g.rtime_last_played * 1000).toISOString().slice(0, 10),
      ach: `${got.length}/${ach.length}`,
      in2026: in26.length,
      first26: in26.length ? new Date(Math.min(...in26.map((x) => x.unlocktime)) * 1000).toISOString().slice(0, 10) : null,
      last26: in26.length ? new Date(Math.max(...in26.map((x) => x.unlocktime)) * 1000).toISOString().slice(0, 10) : null,
      endish: in26.filter((x) => END.test(`${x.name} ${x.description ?? ""}`)).map((x) => `${x.name}: ${x.description ?? ""}`).slice(0, 6),
    });
  }
  out.sort((a, b) => (a.last < b.last ? 1 : -1));
  return NextResponse.json({ count: out.length, recent: recent?.response?.games?.map((g: any) => [g.appid, g.name, g.playtime_2weeks, g.playtime_forever]) ?? [], games: out });
}
