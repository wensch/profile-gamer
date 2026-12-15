// POST /api/csp-report — o navegador manda aqui o que a política de teste (Report-Only)
// teria bloqueado. Só registra no log da Vercel; não guarda nada e não devolve conteúdo.
const MAX_BYTES = 16 * 1024;

export async function POST(req: Request) {
  // Relatório real tem poucos KB: corpo grande nem é lido.
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return new Response(null, { status: 413 });
  const body = (await readLimited(req, MAX_BYTES)).slice(0, 4000);
  try {
    const r = JSON.parse(body)?.["csp-report"] ?? {};
    console.warn("csp-report", r["violated-directive"] ?? r["effective-directive"], r["blocked-uri"], r["document-uri"]);
  } catch {
    console.warn("csp-report (formato inesperado)", body.slice(0, 300));
  }
  return new Response(null, { status: 204 });
}

/** Lê no máximo `limit` bytes do corpo (vale mesmo sem content-length). */
async function readLimited(req: Request, limit: number): Promise<string> {
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (size < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.byteLength;
    }
  } catch {
    return "";
  } finally {
    void reader.cancel().catch(() => {});
  }
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, limit));
}
