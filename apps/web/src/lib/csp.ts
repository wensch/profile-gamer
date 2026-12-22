// Política de segurança de conteúdo (CSP), em vigor: o navegador bloqueia o que estiver fora
// da lista e avisa em /api/csp-report.
//
// - Páginas de perfil (/p/*) e comparação (/comparar/*): o proxy gera um nonce por visita e só scripts com ele rodam
//   ('strict-dynamic' deixa esses carregarem os pedaços do app). Um script injetado não roda.
// - Demais páginas (estáticas, em cache): o Next injeta scripts inline sem nonce, então ficam
//   com 'unsafe-inline'. Elas não mostram dados vindos de terceiros.
export function buildCsp(nonce?: string): string {
  const script = nonce ? `'self' 'nonce-${nonce}' 'strict-dynamic'` : "'self' 'unsafe-inline'";
  return [
    "default-src 'self'",
    `script-src ${script}`,
    // Estilos inline (gradientes, cores do pilar) continuam liberados: não executam código.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.steamstatic.com https://steamcdn-a.akamaihd.net",
    "media-src 'self' blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "report-uri /api/csp-report",
  ].join("; ");
}
