import { NextResponse } from "next/server";

// TEMPORÁRIO (branch de teste, nunca vai para main).
export const dynamic = "force-dynamic";

const WATCH = [1887840, 968950, 1102130, 3587610, 892970]; // Crab, Sifu, Florence, Dark Queen, Valheim

export async function GET() {
  const key = process.env.STEAM_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: "sem chave" });
  const base = "https://api.steampowered.com/IPlayerService/ClientGetLastPlayedTimes/v1/";
  const sig = async (url: string) => {
    const r = await fetch(url, { cache: "no-store" });
    const g: { appid: number; playtime_forever: number }[] = (await r.json().catch(() => ({})))?.response?.games ?? [];
    return { status: r.status, count: g.length, crab: g.find((x) => x.appid === 1887840)?.playtime_forever ?? null, first: g.slice(0, 3).map((x) => x.appid) };
  };
  const other = "76561197960287930";
  return NextResponse.json(
    {
      semId: await sig(`${base}?key=${key}&min_last_played=0`),
      outroSteamid: await sig(`${base}?key=${key}&min_last_played=0&steamid=${other}`),
      outroInputJson: await sig(`${base}?key=${key}&input_json=${encodeURIComponent(JSON.stringify({ min_last_played: 0, steamid: other }))}`),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
