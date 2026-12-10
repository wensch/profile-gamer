"use client";

import { formatBRL, type Dossier } from "@app/core/steam";
import { CountUp } from "@/components/fx/CountUp";
import { Ring } from "@/components/fx/Ring";

export function MetricsGrid({ dossier }: { dossier: Dossier }) {
  const m = dossier.metrics;
  const hasLibrary = m.totalGames > 0;
  const platRate = m.gamesWithAchievements ? m.perfectGames.length / m.gamesWithAchievements : 0;

  const cards = [
    {
      label: "Taxa de Ativação",
      ring: m.activationRate,
      center: hasLibrary ? `${Math.round(m.activationRate * 100)}%` : "—",
      color: "var(--color-accent)",
      detail: hasLibrary ? `${m.playedGames} jogados · ${m.backlogGames} no backlog` : "Biblioteca indisponível",
      reading:
        m.activationRate < 0.35
          ? "Backlog gigante: coleciona muito mais do que joga."
          : m.activationRate < 0.65
            ? "Equilíbrio entre colecionar e jogar."
            : "Joga quase tudo o que tem.",
    },
    {
      label: "Concentração no Top 7",
      ring: m.top7Share,
      center: hasLibrary ? `${Math.round(m.top7Share * 100)}%` : "—",
      color: "var(--color-accent-2)",
      detail: hasLibrary
        ? `${Math.round(m.top7Minutes / 60).toLocaleString("pt-BR")}h de ${Math.round(m.totalMinutes / 60).toLocaleString("pt-BR")}h`
        : "",
      reading: m.top7Share >= 0.5 ? "Fiel a poucos títulos: quando clica, vira moradia." : "Explorador: horas espalhadas.",
    },
    {
      label: "Índice de Platinas",
      ring: platRate,
      center: String(m.perfectGames.length),
      color: "var(--color-gold)",
      gold: true,
      detail: `${m.perfectWeighty} com 10+ conquistas · de ${m.gamesWithAchievements} com conquistas`,
      reading: m.perfectWeighty >= 2 ? "Platinador seletivo: fecha 100% quando se apaixona." : "Não caça conquistas.",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className={`dossier-card flex flex-col p-5 ${c.gold ? "ring-1 ring-gold/25" : ""}`}>
          <div className="text-xs tracking-wide text-mute uppercase">{c.label}</div>
          <div className="mt-4 flex items-center gap-4">
            <Ring value={c.ring} color={c.color}>
              <span className={`font-display text-xl font-bold ${c.gold ? "text-gold" : "text-white"}`}>{c.center}</span>
            </Ring>
            <div className="text-xs text-mute">{c.detail}</div>
          </div>
          <p className="mt-4 border-t border-line/50 pt-3 text-sm text-ink">{c.reading}</p>
        </div>
      ))}
      <div className="dossier-card flex flex-col overflow-hidden p-5">
        <div className="text-xs tracking-wide text-mute uppercase">Ticket Médio da Wishlist</div>
        <div className="font-display mt-4 text-4xl font-bold text-white">
          {m.avgTicketCents != null ? (
            <CountUp value={m.avgTicketCents / 100} format={(n) => formatBRL(Math.round(n * 100))} />
          ) : (
            "—"
          )}
        </div>
        <div className="mt-1 text-xs text-mute">
          Mediana {formatBRL(m.medianTicketCents)} · {m.wishlistPriced} com preço
        </div>
        <div className="mt-4 rounded-lg bg-void-2/70 px-3 py-2">
          <div className="text-[11px] text-mute">Valor total da lista</div>
          <div className="font-display text-lg font-semibold text-accent">{formatBRL(m.wishlistTotalCents)}</div>
        </div>
      </div>
    </div>
  );
}
