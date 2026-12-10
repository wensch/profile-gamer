"use client";

// Contexto do dossiê no cliente + índice de artes por nome de jogo.
// As seções recebem só nomes (top 7, insights, pilares...) e buscam a capa aqui.
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { normalizeTitle, type Dossier, type GameArt, type PillarId } from "@app/core/steam";

export interface GameRef {
  name: string;
  appId: number | null;
  art: GameArt | null;
  headerImage: string | null;
  pillar: PillarId;
}

interface Ctx {
  dossier: Dossier;
  find: (name: string) => GameRef;
  /** Banner do topo: hero do jogo mais jogado (ou do topo da wishlist). */
  bannerImage: string | null;
}

const DossierCtx = createContext<Ctx | null>(null);

export function DossierProvider({ dossier, children }: { dossier: Dossier; children: ReactNode }) {
  const value = useMemo<Ctx>(() => {
    const index = new Map<string, GameRef>();
    for (const g of [...dossier.wishlist, ...dossier.library]) {
      index.set(normalizeTitle(g.name), {
        name: g.name,
        appId: g.appId,
        art: g.art,
        headerImage: g.headerImage,
        pillar: g.pillar,
      });
    }
    const find = (name: string): GameRef =>
      index.get(normalizeTitle(name)) ?? { name, appId: null, art: null, headerImage: null, pillar: "other" };
    const candidates = [
      ...dossier.metrics.top7.map((t) => t.name),
      ...dossier.topWishlist.map((t) => t.name),
    ];
    const bannerImage = candidates.map((n) => find(n).art?.hero).find(Boolean) ?? null;
    return { dossier, find, bannerImage };
  }, [dossier]);
  return <DossierCtx.Provider value={value}>{children}</DossierCtx.Provider>;
}

export function useDossier(): Ctx {
  const ctx = useContext(DossierCtx);
  if (!ctx) throw new Error("useDossier fora do DossierProvider");
  return ctx;
}
