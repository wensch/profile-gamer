import { NextResponse } from "next/server";
import { isSteamId64 } from "@app/core/steam";
import { FamilyError, familyConfigured, importFamily, removeFamily } from "@/lib/family";

export const maxDuration = 30;

// POST /api/steam/family  { steamId, token, action?: "import" | "remove" }
// O token da sessão Steam da pessoa é usado só nesta requisição e descartado.
// Nada aqui registra o corpo do pedido (o token nunca vai para log).

const LIMIT = 10; // tentativas por IP por hora (por instância)
const tries = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (tries.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  tries.set(ip, recent);
  if (tries.size > 5000) tries.clear();
  return recent.length > LIMIT;
}

export async function POST(req: Request) {
  const noStore = { "Cache-Control": "no-store" };
  if (!familyConfigured()) {
    return NextResponse.json({ error: "UNAVAILABLE", message: "Indisponível neste servidor." }, { status: 503, headers: noStore });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Muitas tentativas. Tente de novo em uma hora." },
      { status: 429, headers: noStore },
    );
  }

  let body: { steamId?: unknown; token?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST", message: "Pedido inválido." }, { status: 400, headers: noStore });
  }
  const steamId = typeof body.steamId === "string" ? body.steamId : "";
  const token = typeof body.token === "string" ? body.token : "";
  if (!isSteamId64(steamId) || !token) {
    return NextResponse.json({ error: "BAD_REQUEST", message: "Pedido inválido." }, { status: 400, headers: noStore });
  }

  try {
    if (body.action === "remove") {
      await removeFamily(steamId, token);
      return NextResponse.json({ ok: true, count: 0 }, { headers: noStore });
    }
    const games = await importFamily(steamId, token);
    return NextResponse.json({ ok: true, count: games.length }, { headers: noStore });
  } catch (e) {
    if (e instanceof FamilyError) {
      return NextResponse.json({ error: e.code, message: e.message }, { status: e.status, headers: noStore });
    }
    console.error("profile-gamer: importação da família falhou", e instanceof Error ? e.name : "erro");
    return NextResponse.json(
      { error: "UNAVAILABLE", message: "Algo deu errado. Tente de novo." },
      { status: 500, headers: noStore },
    );
  }
}
