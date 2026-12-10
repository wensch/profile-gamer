import { NextResponse, type NextRequest } from "next/server";

// Link do dossiê cortado no meio de um "%" (ex.: colado do WhatsApp: /p/abc%E2%80) fazia o
// Next quebrar ao decodificar o parâmetro e mostrar um 500 cru. Aqui o "%" solto vira "%25":
// a página recebe o texto literal e mostra o erro amigável de "perfil não encontrado".
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  try {
    decodeURIComponent(path);
    return NextResponse.next();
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
}

export const config = { matcher: "/p/:path*" };
