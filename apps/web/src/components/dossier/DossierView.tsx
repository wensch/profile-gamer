"use client";

import dynamic from "next/dynamic";
import { SteamLink } from "@/components/ui/SteamLink";

// Um único componente cliente recebe o dossiê: o payload (biblioteca + wishlist)
// viaja uma vez só do servidor para o navegador.
import { unpackDossier, type AiReading as Reading, type PackedDossier } from "@app/core/steam";
import { Section } from "@/components/ui/Section";
import { AiReading, type AiInitial } from "./AiReading";
import { dockIcon, MobileDock, type DockItem } from "./MobileDock";
import { useEffect, useMemo, useState } from "react";
import { pushRecent } from "@/lib/recent";
import { DossierProvider } from "@/lib/art";
// Gráficos (recharts, ~500 KB) baixam depois do resto: eles só desenham no navegador de qualquer jeito.
const chartBox = (h: string) =>
  function ChartLoading() {
    return <div className={`${h} w-full animate-pulse rounded-lg bg-void-2/50`} aria-hidden />;
  };
const PillarRadar = dynamic(() => import("./Charts").then((m) => m.PillarRadar), {
  ssr: false,
  loading: chartBox("h-[320px] sm:h-[340px]"),
});
const HoursByPillarChart = dynamic(() => import("./Charts").then((m) => m.HoursByPillarChart), {
  ssr: false,
  loading: chartBox("h-[300px]"),
});
const PriceBandChart = dynamic(() => import("./Charts").then((m) => m.PriceBandChart), {
  ssr: false,
  loading: chartBox("h-[180px]"),
});
import { ExportBar } from "./ExportBar";
import { Explorer } from "./Explorer";
import { HallOfFame, TrophyRoom } from "./HallOfFame";
import { Insights } from "./Insights";
import { MetricsGrid } from "./MetricsGrid";
import { HotRadar, PlayedPillars, WishedPillars } from "./Pillars";
import { ProfileHero } from "./ProfileHero";
import { StatusBanner } from "./StatusBanner";

const NAV = [
  ["ia", "Leitura da IA"],
  ["hall", "Hall da Fama"],
  ["raio-x", "Raio-X"],
  ["pilares", "Pilares"],
  ["wishlist", "Wishlist"],
  ["insights", "8 ou 80"],
  ["explorador", "Explorador"],
] as const;

export function DossierView({
  dossier: packed,
  shareUrl,
  query,
  aiEnabled,
  initialAi,
}: {
  dossier: PackedDossier;
  shareUrl: string;
  query: string;
  aiEnabled: boolean;
  initialAi: AiInitial;
}) {
  // O servidor manda o dossiê compactado (URLs de capa encurtadas); aqui volta ao normal.
  const dossier = useMemo(() => unpackDossier(packed), [packed]);
  const [aiReading, setAiReading] = useState<Reading | null>(initialAi?.reading ?? null);
  const m = dossier.metrics;
  const hasLibrary = dossier.library.length > 0;
  const hasWishlist = dossier.wishlist.length > 0;

  // Guarda no aparelho para a lista "Vistos recentemente" da home.
  useEffect(() => {
    pushRecent({
      slug: query,
      name: dossier.profile.personaName,
      avatar: dossier.profile.avatarUrl,
      archetype: dossier.archetype.title,
    });
  }, [query, dossier.profile.personaName, dossier.profile.avatarUrl, dossier.archetype.title]);

  const dock = useMemo<DockItem[]>(
    () =>
      [
        aiEnabled && { id: "ia", label: "IA", icon: dockIcon("ai") },
        hasLibrary && { id: "hall", label: "Hall", icon: dockIcon("hall") },
        { id: "pilares", label: "Pilares", icon: dockIcon("pilares") },
        hasWishlist && { id: "wishlist", label: "Desejos", icon: dockIcon("wish") },
        { id: "explorador", label: "Explorar", icon: dockIcon("explorar") },
      ].filter(Boolean) as DockItem[],
    [aiEnabled, hasLibrary, hasWishlist],
  );

  return (
    <DossierProvider dossier={dossier}>
      <ProfileHero />

      <div className="no-print z-20 hidden border-b border-line/40 bg-void/85 backdrop-blur-md md:sticky md:top-14 md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <nav aria-label="Seções" className="no-scrollbar flex gap-1 overflow-x-auto">
            {NAV.filter(([id]) => id !== "ia" || aiEnabled).map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-mute transition hover:bg-panel hover:text-accent"
              >
                {label}
              </a>
            ))}
          </nav>
          <ExportBar dossier={dossier} query={query} shareUrl={shareUrl} ai={aiReading} />
        </div>
      </div>

      <MobileDock items={dock} actions={<ExportBar dossier={dossier} query={query} shareUrl={shareUrl} variant="sheet" ai={aiReading} />} />

      <main className="pb-dock mx-auto max-w-6xl space-y-16 px-4 py-8 md:space-y-20 md:py-10">
        <StatusBanner dossier={dossier} />

        {aiEnabled && (
          <Section id="ia" code="AI" title="Leitura da IA" subtitle="Tipo de gamer, manias e recomendações sob medida.">
            <AiReading query={query} initial={initialAi} onReading={setAiReading} />
          </Section>
        )}

        {hasLibrary && (
          <Section id="hall" code="01" title="Hall da Fama" subtitle="Os 7 jogos que mais receberam horas da vida.">
            <HallOfFame />
            <div className="mt-6">
              <TrophyRoom />
            </div>
          </Section>
        )}

        <Section id="raio-x" code="02" title="Raio-X Numérico" subtitle="As métricas que definem o comportamento.">
          <MetricsGrid dossier={dossier} />
        </Section>

        <Section
          id="pilares"
          code="03"
          title="Os Pilares do Jogador"
          subtitle="Onde as horas realmente vão: jogos agrupados por afinidade mecânica e temática."
        >
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            <div className="dossier-card p-5">
              <div className="text-xs tracking-wide text-mute uppercase">DNA gamer: o que joga × o que deseja</div>
              <PillarRadar dossier={dossier} />
            </div>
            <div className="dossier-card flex flex-col p-5">
              <div className="text-xs tracking-wide text-mute uppercase">Horas por pilar</div>
              {hasLibrary ? (
                <HoursByPillarChart dossier={dossier} />
              ) : (
                <p className="py-10 text-sm text-mute">Biblioteca indisponível para este perfil.</p>
              )}
            </div>
          </div>
          <div className="dossier-card mt-5 p-6">
            <div className="font-mono text-[10px] tracking-[0.3em] text-gold">LEITURA DO ARQUÉTIPO</div>
            <p className="font-display mt-2 text-xl font-bold text-white sm:text-2xl">{dossier.archetype.title}</p>
            <p className="mt-3 max-w-4xl leading-relaxed text-ink">{dossier.archetype.description}</p>
          </div>
          {hasLibrary && (
            <div className="mt-5">
              <PlayedPillars />
            </div>
          )}
        </Section>

        <Section
          id="wishlist"
          code="04"
          title="O Que Mais Deseja"
          subtitle={`Padrões da wishlist de ${m.wishlistCount.toLocaleString("pt-BR")} jogos.`}
        >
          {hasWishlist ? (
            <>
              <div className="mb-2 text-xs tracking-wide text-mute uppercase">Radar mais quente: top 10</div>
              <HotRadar />
              <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1fr]">
                <div className="dossier-card p-5">
                  <div className="mb-3 text-xs tracking-wide text-mute uppercase">Faixas de preço</div>
                  <PriceBandChart dossier={dossier} />
                </div>
                <div className="dossier-card p-5">
                  <div className="text-xs tracking-wide text-mute uppercase">Os mais caros da lista</div>
                  <ol className="mt-3 space-y-2">
                    {m.topExpensive.map((t) => (
                      <li key={t.priority} className="flex items-center gap-3 text-sm">
                        <span className="w-10 font-mono text-xs text-accent">#{t.priority}</span>
                        <SteamLink appId={dossier.wishlist.find((w) => w.priority === t.priority)?.appId} name={t.name} className="min-w-0 flex-1 truncate rounded-sm text-ink hover:text-accent hover:underline">
                          {t.name}
                        </SteamLink>
                        <span className="font-mono text-gold">
                          {(t.priceCents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
              <div className="mt-5">
                <WishedPillars />
              </div>
            </>
          ) : (
            <p className="text-sm text-mute">Wishlist indisponível para este perfil.</p>
          )}
        </Section>

        <Section
          id="insights"
          code="05"
          title='O padrão "8 ou 80"'
          subtitle="Insights detectados cruzando horas, demos, notas e wishlist."
        >
          <Insights />
        </Section>

        <Section id="explorador" code="06" title="Explorador" subtitle="Biblioteca e wishlist completas, com busca, filtros e ordenação.">
          <Explorer dossier={dossier} />
        </Section>
      </main>
    </DossierProvider>
  );
}
