import { NextResponse } from "next/server";
import { getPlayerProfile, resolveSteamId, toErrorResponse } from "@/lib/steam";
import { ACEITAVEL_STEAM_ID } from "@app/core/steam/demo";
import { parseSteamInput } from "@app/core/steam";

// GET /api/steam/profile?q=<SteamID64 | apelido | link>
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    if (parseSteamInput(q)?.kind === "demo") {
      return NextResponse.json({ steamId: ACEITAVEL_STEAM_ID, personaName: "Aceitavel", demo: true });
    }
    const steamId = await resolveSteamId(q);
    const { isPublic, ...profile } = await getPlayerProfile(steamId);
    return NextResponse.json(
      { ...profile, isPublic },
      { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } },
    );
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
