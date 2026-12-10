// POST /api/csp-report — o navegador manda aqui o que a política de teste (Report-Only)
// teria bloqueado. Só registra no log da Vercel; não guarda nada e não devolve conteúdo.
export async function POST(req: Request) {
  const body = (await req.text().catch(() => "")).slice(0, 4000);
  try {
    const r = JSON.parse(body)?.["csp-report"] ?? {};
    console.warn("csp-report", r["violated-directive"] ?? r["effective-directive"], r["blocked-uri"], r["document-uri"]);
  } catch {
    console.warn("csp-report (formato inesperado)", body.slice(0, 300));
  }
  return new Response(null, { status: 204 });
}
