// Perfil de demonstração com persona fictícia ("PixelNômade"): nome, avatar e IDs inventados.
// Biblioteca, horas, conquistas e wishlist também são inventadas (scripts/build-demo.mjs); só as capas vêm da loja.
// Permite usar o app inteiro sem STEAM_API_KEY e sem rede.
import type { RawProfileData } from "../types";
import { DEMO_APPIDS } from "./exemplo.appids";
import { DEMO_BACKLOG, DEMO_PLAYED, DEMO_WISHLIST } from "./exemplo.seed";

// Abaixo do primeiro SteamID64 de conta real (76561197960265728): não aponta para ninguém.
export const DEMO_STEAM_ID = "76561190000000042";

/** Avatar em pixel art (SVG embutido), para não depender de foto de ninguém. */
const DEMO_AVATAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e7490"/><stop offset="1" stop-color="#1e1b4b"/></linearGradient></defs><rect width="16" height="16" fill="url(#a)"/><path d="M7 0h2v1h-2zM7 1h2v1h-2z" fill="#f8fafc"/><path d="M5 2h6v1h-6zM4 3h8v1h-8z" fill="#ef4444"/><path d="M3 4h10v1h-10z" fill="#fca5a5"/><path d="M3 5h1v1h-1zM12 5h1v1h-1z" fill="#12171f"/><path d="M4 5h3v1h-3zM9 5h3v1h-3z" fill="#5b3a29"/><path d="M7 5h2v1h-2zM4 6h8v1h-8zM4 7h1v1h-1zM6 7h4v1h-4zM11 7h1v1h-1zM4 8h1v1h-1zM6 8h4v1h-4zM11 8h1v1h-1zM4 9h8v1h-8zM4 10h8v1h-8zM5 11h2v1h-2zM9 11h2v1h-2z" fill="#f1c7a1"/><path d="M2 6h2v1h-2zM12 6h2v1h-2zM2 7h2v1h-2zM12 7h2v1h-2zM2 8h2v1h-2zM12 8h2v1h-2z" fill="#1a9fff"/><path d="M5 7h1v1h-1zM10 7h1v1h-1zM5 8h1v1h-1zM10 8h1v1h-1z" fill="#12171f"/><path d="M7 11h2v1h-2z" fill="#b45f4a"/><path d="M6 12h4v1h-4z" fill="#d9a983"/><path d="M3 13h10v1h-10zM2 14h5v1h-5zM9 14h5v1h-5zM2 15h5v1h-5zM9 15h5v1h-5z" fill="#7c3aed"/><path d="M7 14h2v1h-2zM7 15h2v1h-2z" fill="#a78bfa"/></svg>`;
export const DEMO_AVATAR = `data:image/svg+xml,${encodeURIComponent(DEMO_AVATAR_SVG)}`;
export const DEMO_REFERENCE_DATE = "2026-12-10T12:00:00.000Z";

export function buildDemoProfile(): RawProfileData {
  return {
    source: "demo",
    fetchedAt: DEMO_REFERENCE_DATE,
    profile: {
      steamId: DEMO_STEAM_ID,
      personaName: "PixelNômade",
      avatarUrl: DEMO_AVATAR,
      profileUrl: "",
      vanity: null,
      countryCode: "BR",
      createdAt: null,
      memberSince: "March 3, 2014",
      location: "Brasil",
    },
    library: [
      ...DEMO_PLAYED.map(([name, minutes, unlocked, total]) => ({
        appId: DEMO_APPIDS[name] ?? null,
        name,
        minutes,
        minutesRecent: 0,
        lastPlayed: null,
        achievements: total != null ? { unlocked: unlocked ?? 0, total } : null,
        tags: [],
        reviewPercent: null,
        reviewCount: null,
        headerImage: null,
        art: null,
      })),
      ...DEMO_BACKLOG.map((name) => ({
        appId: DEMO_APPIDS[name] ?? null,
        name,
        minutes: 0,
        minutesRecent: 0,
        lastPlayed: null,
        achievements: null,
        tags: [],
        reviewPercent: null,
        reviewCount: null,
        headerImage: null,
        art: null,
      })),
    ],
    wishlist: DEMO_WISHLIST.map(([priority, name, priceCents, free]) => ({
      appId: DEMO_APPIDS[name] ?? null,
      name,
      priority,
      dateAdded: null,
      priceCents: free ? 0 : priceCents,
      originalPriceCents: null,
      discountPct: 0,
      isFree: free === 1,
      released: free === 1 || priceCents != null,
      releaseLabel: free === 1 || priceCents != null ? null : "Sem preço / Não lançado",
      tags: [],
      reviewPercent: null,
      reviewCount: null,
      headerImage: null,
      art: null,
    })),
    libraryStatus: "ok",
    wishlistStatus: "ok",
    warnings: [
      "Modo demonstração: PixelNômade é uma persona fictícia, criada para mostrar o dossiê.",
    ],
  };
}
