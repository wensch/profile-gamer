import type { ReactNode } from "react";

/** Página do jogo na loja da Steam; sem appId, a busca da loja pelo nome. */
export function steamUrl(appId: number | null | undefined, name: string): string {
  return appId
    ? `https://store.steampowered.com/app/${appId}/`
    : `https://store.steampowered.com/search/?term=${encodeURIComponent(name)}`;
}

/** Envolve capa ou nome de um jogo com o link para a Steam (abre em nova aba). */
export function SteamLink({
  appId,
  name,
  className = "",
  children,
}: {
  appId: number | null | undefined;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={steamUrl(appId, name)}
      target="_blank"
      rel="noopener noreferrer"
      title={`Ver ${name} na Steam`}
      className={`rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
    >
      {children}
    </a>
  );
}
