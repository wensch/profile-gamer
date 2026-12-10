// Perfil de demonstração "Aceitavel", montado a partir do dossiê de referência.
// Permite usar o app inteiro sem STEAM_API_KEY e sem rede.
import type { RawProfileData } from "../types";
import { ACEITAVEL_APPIDS } from "./aceitavel.appids";
import { ACEITAVEL_BACKLOG, ACEITAVEL_PLAYED, ACEITAVEL_WISHLIST } from "./aceitavel.seed";

export const ACEITAVEL_STEAM_ID = "76561198202813957";
export const DEMO_REFERENCE_DATE = "2026-12-10T12:00:00.000Z";

export function buildAceitavelDemo(): RawProfileData {
  return {
    source: "demo",
    fetchedAt: DEMO_REFERENCE_DATE,
    profile: {
      steamId: ACEITAVEL_STEAM_ID,
      personaName: "Aceitavel",
      avatarUrl: null,
      profileUrl: "https://steamcommunity.com/id/aceitave1",
      vanity: "aceitave1",
      countryCode: "BR",
      createdAt: null,
      memberSince: "June 20, 2015",
      location: "Brasil",
    },
    library: [
      ...ACEITAVEL_PLAYED.map(([name, minutes, unlocked, total]) => ({
        appId: ACEITAVEL_APPIDS[name] ?? null,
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
      ...ACEITAVEL_BACKLOG.map((name) => ({
        appId: ACEITAVEL_APPIDS[name] ?? null,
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
    wishlist: ACEITAVEL_WISHLIST.map(([priority, name, priceCents, free]) => ({
      appId: ACEITAVEL_APPIDS[name] ?? null,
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
      "Modo demonstração: dados consolidados do dossiê de referência do perfil público Aceitavel (10/12/2026).",
    ],
  };
}
