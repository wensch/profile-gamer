import { NextResponse } from "next/server";
import { AiError, getOrCreateReading } from "@/lib/ai";
import { getDossier, toErrorResponse } from "@/lib/steam";

export const maxDuration = 60;

// POST /api/steam/ai  { q: <SteamID64 | apelido | link | exemplo> }
// Devolve a leitura por IA do perfil (do cache quando possível).
export async function POST(req: Request) {
  // Só o próprio site chama: JSON obrigatório (outro site não manda sem preflight) e, quando o
  // navegador informa, a origem tem de ser a mesma. Sem isso, qualquer página podia fazer os
  // visitantes dela gastarem a cota de IA.
  const type = req.headers.get("content-type") ?? "";
  const site = req.headers.get("sec-fetch-site");
  if (!type.toLowerCase().startsWith("application/json") || (site && site !== "same-origin" && site !== "none")) {
    return NextResponse.json({ error: "FORBIDDEN", message: "Requisição recusada." }, { status: 403 });
  }
  let q = "";
  try {
    const body = (await req.json()) as { q?: unknown };
    q = typeof body.q === "string" ? body.q.slice(0, 200) : "";
  } catch {
    return NextResponse.json({ error: "INVALID_INPUT", message: "JSON inválido." }, { status: 400 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "local";
  try {
    const dossier = await getDossier(q);
    const result = await getOrCreateReading(dossier, ip);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof AiError) {
      return NextResponse.json({ error: e.code, message: e.message }, { status: e.status });
    }
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
