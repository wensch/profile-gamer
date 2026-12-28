/**
 * Caminho sem o perfil, para a medição de acessos: sabemos que alguém abriu um dossiê,
 * nunca de quem. /p/fulano -> /p/[perfil]; /comparar/a/b -> /comparar/[a]/[b].
 * Só o exemplo (persona fictícia) continua identificado.
 */
export function anonymousPath(path: string): string {
  if (/^\/p\/exemplo\/?$/i.test(path)) return "/p/exemplo";
  if (/^\/p\//i.test(path)) return "/p/[perfil]";
  if (/^\/comparar\//i.test(path)) return "/comparar/[a]/[b]";
  return path;
}

/** O mesmo para o endereço completo; descarta também a query e o #. */
export function anonymousUrl(url: string): string {
  const u = new URL(url);
  return u.origin + anonymousPath(u.pathname);
}
