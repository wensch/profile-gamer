"use client";

// Um único componente cliente recebe o dossiê: o payload (biblioteca + wishlist)
// viaja uma vez só do servidor para o navegador.
import { formatBRL, type Dossier } from "@app/core/steam";
import { Section } from "@/components/ui/Section";
import { HoursByPillarChart, PriceBandChart } from "./Charts";
import { ExportBar } from "./ExportBar";
import { Explorer } from "./Explorer";
import { Insights } from "./Insights";
import { MetricsGrid } from "./MetricsGrid";
import { PlayedPillars, WishedPillars } from "./Pillars";
import { PlayerCard } from "./PlayerCard";
import { StatusBanner } from "./StatusBanner";

const NAV = [
  ["raio-x", "Raio-X"],
  ["pilares", "Pilares"],
  ["wishlist", "Wishlist"],
  ["insights", "8 ou 80"],
  ["explorador", "Explorador"],
] as const;

export function DossierView({ dossier, shareUrl }: { dossier: Dossier; shareUrl: string }) {
  const m = dossier.metrics;
  const hasLibrary = dossier.library.length > 0;
  const hasWishlist = dossier.wishlist.length > 0;

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-8">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Seções" className="no-print flex flex-wrap gap-1">
            {NAV.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="rounded px-2.5 py-1 font-mono text-[11px] tracking-wider text-mute uppercase hover:bg-panel hover:text-accent"
              >
                {label}
              </a>
            ))}
          </nav>
          <ExportBar dossier={dossier} shareUrl={shareUrl} />
        </div>
        <StatusBanner dossier={dossier} />
        <PlayerCard dossier={dossier} />
      </div>

      <Section id="raio-x" code="01" title="Raio-X Numérico da Conta" subtitle="As métricas que definem o comportamento.">
        <MetricsGrid dossier={dossier} />
      </Section>

      <Section
        id="pilares"
        code="02"
        title="Os Pilares do Jogador"
        subtitle="Onde as horas realmente vão: jogos agrupados por afinidade mecânica e temática."
      >
        {hasLibrary ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
            <div className="dossier-card p-5">
              <div className="mb-2 text-xs text-mute">Distribuição de horas por pilar</div>
              <HoursByPillarChart dossier={dossier} />
            </div>
            <div className="dossier-card p-5">
              <div className="font-mono text-[10px] tracking-[0.25em] text-gold/90">LEITURA DO ARQUÉTIPO</div>
              <p className="mt-2 text-lg font-semibold text-white">{dossier.archetype.title}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink">{dossier.archetype.description}</p>
              {m.perfectGames.length > 0 && (
                <div className="mt-4 border-t border-line/50 pt-4">
                  <div className="text-xs text-mute">Platinas de honra (100% das conquistas)</div>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {m.perfectGames.slice(0, 8).map((g) => (
                      <li
                        key={g.name}
                        className="animate-glow rounded border border-gold/50 bg-gold/10 px-2 py-0.5 text-xs text-gold"
                      >
                        ★ {g.name} <span className="font-mono opacity-80">{g.achievements.unlocked}/{g.achievements.total}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-mute">Biblioteca indisponível para este perfil.</p>
        )}
        {hasLibrary && (
          <div className="mt-6">
            <PlayedPillars dossier={dossier} />
          </div>
        )}
      </Section>

      <Section
        id="wishlist"
        code="03"
        title="O Que Mais Deseja"
        subtitle={`Padrões da wishlist de ${m.wishlistCount.toLocaleString("pt-BR")} jogos.`}
      >
        {hasWishlist ? (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="dossier-card p-5">
                <div className="mb-3 text-xs text-mute">Faixas de preço</div>
                <PriceBandChart dossier={dossier} />
              </div>
              <div className="dossier-card p-5">
                <div className="text-xs text-mute">Top 10 imediato: o radar mais quente</div>
                <ol className="mt-3 space-y-1.5">
                  {dossier.topWishlist.map((t) => (
                    <li key={t.priority} className="flex items-center gap-3 text-sm">
                      <span className="w-8 font-mono text-xs text-accent">#{t.priority}</span>
                      <span className="flex-1 truncate text-ink">{t.name}</span>
                      <span className="font-mono text-xs text-mute">
                        {t.priceCents != null ? formatBRL(t.priceCents) : "não lançado"}
                      </span>
                    </li>
                  ))}
                </ol>
                {m.topExpensive.length > 0 && (
                  <p className="mt-4 border-t border-line/50 pt-3 text-xs text-mute">
                    Mais caros:{" "}
                    {m.topExpensive
                      .slice(0, 4)
                      .map((t) => `${t.name} (${formatBRL(t.priceCents)})`)
                      .join(" · ")}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-6">
              <WishedPillars dossier={dossier} />
            </div>
          </>
        ) : (
          <p className="text-sm text-mute">Wishlist indisponível para este perfil.</p>
        )}
      </Section>

      <Section
        id="insights"
        code="04"
        title='Cruzamento Comportamental: o padrão "8 ou 80"'
        subtitle="Insights detectados automaticamente cruzando horas, demos, notas e wishlist."
      >
        <Insights dossier={dossier} />
      </Section>

      <Section id="explorador" code="05" title="Explorador" subtitle="Biblioteca e wishlist completas, com busca, filtros e ordenação.">
        <Explorer dossier={dossier} />
      </Section>
    </main>
  );
}
