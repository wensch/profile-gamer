// GET /api/img?u=<url da Steam>
// Repassa imagens dos CDNs da Steam pela nossa origem. O gerador de vídeo desenha as capas
// num <canvas>; imagem de outra origem sem CORS "suja" o canvas e impede gravar o vídeo.
// Só hosts da Steam e só imagens: não serve de proxy aberto.

const ALLOWED_HOST = /^(?:[a-z0-9-]+\.)*(?:steamstatic\.com|steamcdn-a\.akamaihd\.net)$/i;
const MAX_BYTES = 5 * 1024 * 1024;
// Só bitmaps: SVG pode carregar script, e o canvas não precisa dele.
const BITMAP = /^image\/(?:jpeg|png|webp|gif|avif)$/i;

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u") ?? "";
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("URL inválida", { status: 400 });
  }
  if (target.protocol !== "https:" || !ALLOWED_HOST.test(target.hostname) || target.port) {
    return new Response("Host não permitido", { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(target, { signal: AbortSignal.timeout(8000), redirect: "error" });
  } catch {
    return new Response("Falha ao buscar a imagem", { status: 502 });
  }
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!res.ok || !BITMAP.test(type)) return new Response("Imagem indisponível", { status: 404 });
  if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) {
    return new Response("Imagem grande demais", { status: 413 });
  }
  const body = await res.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return new Response("Imagem grande demais", { status: 413 });

  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
