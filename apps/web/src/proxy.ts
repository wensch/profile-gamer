import { NextResponse, type NextRequest } from "next/server";
import { parseSteamInput } from "@app/core/steam";
import { buildCsp } from "@/lib/csp";

// Link do dossiê cortado no meio de um "%" (ex.: colado do WhatsApp: /p/abc%E2%80) fazia o
// Next quebrar ao decodificar o parâmetro e mostrar um 500 cru. Aqui o "%" solto vira "%25":
// a página recebe o texto literal e mostra o erro amigável.
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  try {
    decodeURIComponent(path);
  } catch {
    let fixed = path.replace(/%(?![0-9a-f]{2})/gi, "%25");
    try {
      decodeURIComponent(fixed);
    } catch {
      fixed = path.replace(/%/g, "%25");
    }
    const url = req.nextUrl.clone();
    url.pathname = fixed;
    return NextResponse.redirect(url, 308);
  }

  // /p/<texto que nem parece perfil Steam> (ex.: /p/%25, /p/a b): responde 404 com a mesma
  // explicação, sem consultar a Steam. Nomes com formato válido mas inexistentes seguem para a
  // página (a tela de carregamento já começou, então ali o status fica 200 com noindex).
  // Link inválido: página estática (sem nonce nos scripts), fica com a CSP das demais.
  // Sem distinção de maiúsculas: a Vercel serve /P/... pela mesma rota.
  const slug = path.match(/^\/p\/([^/]+)\/?$/i)?.[1];
  // Comparação (/comparar/<seu>/<amigo>): também mostra dados vindos da Steam, então leva nonce.
  const pair = path.match(/^\/comparar\/([^/]+)\/([^/]+)\/?$/)?.slice(1);
  const slugs = slug ? [slug] : pair;
  if (slugs && slugs.some((s) => !parseSteamInput(s))) {
    const res = NextResponse.rewrite(new URL("/perfil-invalido", req.url));
    res.headers.set("Content-Security-Policy", buildCsp());
    return res;
  }
  // Só o dossiê e a comparação são renderizados a cada visita e podem levar nonce. O resto que
  // passa aqui (404 de /p/x/y, imagem de compartilhamento) vem de cache: CSP sem nonce.
  if (!slugs) {
    const res = NextResponse.next();
    res.headers.set("Content-Security-Policy", buildCsp());
    return res;
  }

  // Nonce novo a cada visita: o Next o lê da CSP da requisição e põe nos próprios scripts.
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

// /P/... também (a Vercel não diferencia maiúsculas nesta rota).
export const config = { matcher: ["/p/:path*", "/P/:path*", "/comparar/:path*"] };
