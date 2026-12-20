import { NextResponse } from "next/server";
import { packDossier } from "@app/core/steam";
import { getDossier, toErrorResponse } from "@/lib/steam";

export const maxDuration = 60;

// GET /api/steam/lists?q=<perfil>
// Biblioteca e wishlist completas (compactadas). A página manda só uma parte na primeira carga
// e o explorador/exportação buscam o resto aqui.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    const dossier = await getDossier(q);
    const { library, wishlist } = packDossier(dossier);
    return NextResponse.json(
      { library, wishlist },
      {
        headers: {
          "Cache-Control": dossier.partial ? "public, s-maxage=60, stale-while-revalidate=300" : "public, s-maxage=900, stale-while-revalidate=3600",
        },
      },
    );
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
