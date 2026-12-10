import { NextResponse } from "next/server";
import { getDossier, toErrorResponse } from "@/lib/steam";

export const maxDuration = 60;

// GET /api/steam/analyze?q=<SteamID64 | apelido | link | exemplo>
// Devolve o Dossier completo em JSON (o mesmo usado pela página e pela exportação).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    const dossier = await getDossier(q);
    return NextResponse.json(dossier, {
      // Dossiê parcial (ex.: a Steam demorou nas conquistas) não fica guardado na CDN.
      headers: {
        "Cache-Control": dossier.partial ? "no-store" : "public, s-maxage=900, stale-while-revalidate=3600",
      },
    });
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
