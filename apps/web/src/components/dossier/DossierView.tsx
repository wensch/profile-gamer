"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { SteamLink } from "@/components/ui/SteamLink";

// Um único componente cliente recebe o dossiê: o payload (biblioteca + wishlist)
// viaja uma vez só do servidor para o navegador.
import { unpackDossier, type AiReading as Reading, type Dossier, type MusicPick, type PackedDossier } from "@app/core/steam";
import { Section } from "@/components/ui/Section";
import { AiReading, type AiInitial } from "./AiReading";
import { dockIcon, MobileDock, type DockItem } from "./MobileDock";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { VideoButton } from "./VideoMaker";
import { Explorer } from "./Explorer";
import { HallOfFame, TrophyRoom } from "./HallOfFame";
import { Insights } from "./Insights";
import { Mixtape } from "./Mixtape";
import { MetricsGrid } from "./MetricsGrid";
import { HotRadar, PlayedPillars, WishedPillars } from "./Pillars";
import { ProfileHero } from "./ProfileHero";
import { StatusBanner } from "./StatusBanner";

const NAV = [
  ["ia", "Leitura da IA"],
  ["hall", "Hall da Fama"],
  ["trilha", "Trilha"],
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
  music,
}: {
  dossier: PackedDossier;
  shareUrl: string;
  query: string;
  aiEnabled: boolean;
  initialAi: AiInitial;
  music: MusicPick[];
}) {
  // O servidor manda o dossiê compactado (URLs de capa encurtadas); aqui volta ao normal.
  const first = useMemo(() => unpackDossier(packed), [packed]);
  // Perfil grande: a página chega com parte das listas (listTotals = totais reais). O resto vem
  // de /api/steam/lists quando a pessoa chega no explorador, baixa os arquivos ou gera a IA.
  const [full, setFull] = useState<Dossier | null>(null);
  const [listsError, setListsError] = useState(false);
  const loading = useRef<Promise<Dossier> | null>(null);
  const dossier = full ?? first;
  const ensureFull = useCallback((): Promise<Dossier> => {
    if (!first.listTotals) return Promise.resolve(first);
    if (!loading.current) {
      setListsError(false);
      // Pelo SteamID (e não pelo jeito que o link foi escrito): uma entrada de CDN por perfil.
      const q = first.source === "steam" ? first.profile.steamId : query;
      loading.current = fetch(`/api/steam/lists?q=${encodeURIComponent(q)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then((lists: Pick<PackedDossier, "library" | "wishlist">) => {
          const d = unpackDossier({ ...packed, library: lists.library, wishlist: lists.wishlist, listTotals: undefined });
          setFull(d);
          return d;
        })
        .catch((e: unknown) => {
          loading.current = null;
          setListsError(true);
          throw e;
        });
    }
    return loading.current;
  }, [first, packed, query]);
  const loadLists = useCallback(() => void ensureFull().catch(() => {}), [ensureFull]);
  const listsPartial = !!dossier.listTotals;
  const totals = dossier.listTotals ?? { library: dossier.library.length, wishlist: dossier.wishlist.length };
  const [aiReading, setAiReading] = useState<Reading | null>(initialAi?.reading ?? null);
  const m = dossier.metrics;
  const hasLibrary = totals.library > 0;
  const hasWishlist = totals.wishlist > 0;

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
            {NAV.filter(([id]) => (id !== "ia" || aiEnabled) && (id !== "trilha" || music.length > 0)).map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-mute transition hover:bg-panel hover:text-accent"
              >
                {label}
              </a>
            ))}
          </nav>
          <ExportBar dossier={dossier} ensureFull={ensureFull} query={query} shareUrl={shareUrl} ai={aiReading} />
        </div>
      </div>

      <MobileDock
        items={dock}
        extra={
          <VideoButton shareUrl={shareUrl} ai={aiReading} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium text-accent">
            <span className="rounded-full px-3 py-1">{dockIcon("video")}</span>
            <span className="truncate">Vídeo</span>
          </VideoButton>
        }
        actions={<ExportBar dossier={dossier} ensureFull={ensureFull} query={query} shareUrl={shareUrl} variant="sheet" ai={aiReading} />} />

      <main className="pb-dock mx-auto max-w-6xl space-y-16 px-4 py-8 md:space-y-20 md:py-10">
        <StatusBanner dossier={dossier} />

        {aiEnabled && (
          <Section id="ia" code="AI" title="Leitura da IA" subtitle="Tipo de gamer, manias e recomendações sob medida.">
            <AiReading
              query={query}
              initial={initialAi}
              onReading={(r) => {
                setAiReading(r);
                // Jogos recomendados agora podem não estar na parte já carregada: busca as capas.
                loadLists();
              }}
            />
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

        {music.length > 0 && (
          <Section id="trilha" code="02" title="Sua trilha sonora" subtitle="Músicas para ouvir jogando, no clima dos jogos que você mais joga.">
            <Mixtape picks={music} />
          </Section>
        )}

        <Section id="raio-x" code="03" title="Raio-X Numérico" subtitle="As métricas que definem o comportamento.">
          <MetricsGrid dossier={dossier} />
        </Section>

        <Section
          id="pilares"
          code="04"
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
            <div className="font-mono text-xs tracking-[0.3em] text-gold">LEITURA DO ARQUÉTIPO</div>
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
          code="05"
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
                        <SteamLink appId={dossier.wishlist.find((w) => w.priority === t.priority)?.appId} name={t.name} className="-my-2 min-w-0 flex-1 truncate rounded-sm py-2 text-ink hover:text-accent hover:underline">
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
          code="06"
          title='O padrão "8 ou 80"'
          subtitle="Insights detectados cruzando horas, demos, notas e wishlist."
        >
          <Insights />
        </Section>

        <Section id="explorador" code="07" title="Explorador" subtitle="Biblioteca e wishlist completas, com busca, filtros e ordenação.">
          <Explorer
            dossier={dossier}
            totals={totals}
            partial={listsPartial}
            failed={listsError}
            onNeedFull={loadLists}
          />
        </Section>

        {/* Quem recebeu o link chega até aqui querendo o seu. */}
        <div className="no-print dossier-card p-6 text-center sm:p-8">
          <p className="font-display text-xl font-bold text-white sm:text-2xl">E o seu perfil, que tipo de gamer é?</p>
          <p className="mt-2 text-sm text-mute">Cole o link do seu perfil Steam e receba o seu dossiê. Sem login.</p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-void transition hover:bg-white"
          >
            Gerar o meu dossiê →
          </Link>
        </div>
      </main>
    </DossierProvider>
  );
}
