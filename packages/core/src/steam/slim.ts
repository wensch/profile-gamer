// Versão compacta do dossiê para mandar ao navegador. Numa biblioteca grande, quase todo o
// peso da página eram URLs de capa repetidas (mesmo prefixo da CDN em todo jogo, a capa
// horizontal duas vezes) e listas de tags que a tela não mostra.
// pack() roda no servidor; unpack() no cliente devolve o formato normal do Dossier.
import { normalizeTitle } from "./pillars";
import type { Dossier, GameArt } from "./types";

const CDN = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
/** Quantas tags por jogo o cliente recebe (a trilha sugerida olha só as primeiras 6). */
const CLIENT_TAGS = 6;
const SAME_AS_HEADER = "=";

export type PackedDossier = Dossier & { packed: true };

function packUrl(url: string | null, appId: number | null): string | null {
  if (!url || appId == null) return url;
  const prefix = `${CDN}${appId}/`;
  return url.startsWith(prefix) ? `~${url.slice(prefix.length)}` : url;
}

function unpackUrl(url: string | null, appId: number | null): string | null {
  if (!url || appId == null || !url.startsWith("~")) return url;
  return `${CDN}${appId}/${url.slice(1)}`;
}

type Game = { appId: number | null; tags: string[]; headerImage: string | null; art: GameArt | null };

function packGame<T extends Game & { name: string }>(g: T, heroes: Set<string>): T {
  const header = g.art?.header ?? null;
  return {
    ...g,
    tags: g.tags.slice(0, CLIENT_TAGS),
    headerImage: header && g.headerImage === header ? SAME_AS_HEADER : packUrl(g.headerImage, g.appId),
    art: g.art && {
      header: packUrl(g.art.header, g.appId),
      capsule: packUrl(g.art.capsule, g.appId),
      // A arte larga só aparece no banner e nos pilares: os outros jogos usam a capa normal.
      hero: heroes.has(normalizeTitle(g.name)) ? packUrl(g.art.hero, g.appId) : null,
    },
  };
}

function unpackGame<T extends Game>(g: T): T {
  const art = g.art && {
    header: unpackUrl(g.art.header, g.appId),
    capsule: unpackUrl(g.art.capsule, g.appId),
    hero: unpackUrl(g.art.hero, g.appId),
  };
  return {
    ...g,
    art,
    headerImage: g.headerImage === SAME_AS_HEADER ? (art?.header ?? null) : unpackUrl(g.headerImage, g.appId),
  };
}

export function packDossier(d: Dossier): PackedDossier {
  const heroes = new Set(
    [
      ...d.metrics.top7.map((g) => g.name),
      ...d.topWishlist.map((g) => g.name),
      ...d.playedPillars.map((p) => p.games[0]?.name ?? ""),
    ].map(normalizeTitle),
  );
  const pack = <T extends Game & { name: string }>(g: T) => packGame(g, heroes);
  return { ...d, library: d.library.map(pack), wishlist: d.wishlist.map(pack), packed: true };
}

export function unpackDossier(d: Dossier | PackedDossier): Dossier {
  if (!("packed" in d)) return d;
  const { packed: _packed, ...rest } = d;
  return { ...rest, library: rest.library.map(unpackGame), wishlist: rest.wishlist.map(unpackGame) };
}
