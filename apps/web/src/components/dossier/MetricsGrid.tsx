import { formatBRL, formatHours, type Dossier } from "@app/core/steam";
import { ProgressBar } from "@/components/ui/ProgressBar";

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function MetricsGrid({ dossier }: { dossier: Dossier }) {
  const m = dossier.metrics;
  const hasLibrary = m.totalGames > 0;
  const cards = [
    {
      label: "Taxa de Ativação",
      value: hasLibrary ? pct(m.activationRate) : "—",
      bar: m.activationRate,
      detail: hasLibrary ? `${m.playedGames} jogados · ${m.backlogGames} no backlog` : "Biblioteca indisponível",
      reading:
        m.activationRate < 0.35
          ? "Backlog gigante: compra (ou ganha) muito mais do que joga."
          : m.activationRate < 0.65
            ? "Equilíbrio entre colecionar e jogar."
            : "Joga quase tudo o que tem.",
    },
    {
      label: "Concentração no Top 7",
      value: hasLibrary ? pct(m.top7Share) : "—",
      bar: m.top7Share,
      detail: hasLibrary ? `${Math.round(m.top7Minutes / 60).toLocaleString("pt-BR")}h de ${Math.round(m.totalMinutes / 60).toLocaleString("pt-BR")}h` : "",
      reading: m.top7Share >= 0.5 ? "Fiel a poucos títulos: quando clica, vira moradia." : "Explorador: horas espalhadas.",
    },
    {
      label: "Índice de Platinas",
      value: `${m.perfectGames.length}`,
      bar: m.gamesWithAchievements ? m.perfectGames.length / m.gamesWithAchievements : 0,
      gold: true,
      detail: `${m.perfectWeighty} com 10+ conquistas · ${m.gamesWithAchievements} jogos com conquistas`,
      reading: m.perfectWeighty >= 2 ? "Platinador seletivo: fecha 100% quando se apaixona." : "Não caça conquistas.",
    },
    {
      label: "Ticket Médio da Wishlist",
      value: formatBRL(m.avgTicketCents),
      bar: m.avgTicketCents ? Math.min(1, m.avgTicketCents / 20000) : 0,
      detail: `Mediana ${formatBRL(m.medianTicketCents)} · ${m.wishlistPriced} com preço`,
      reading: `Valor total da lista: ${formatBRL(m.wishlistTotalCents)}`,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className={`dossier-card p-5 ${c.gold ? "ring-1 ring-gold/30" : ""}`}>
          <div className="text-xs text-mute">{c.label}</div>
          <div className={`mt-1 font-mono text-3xl font-bold ${c.gold ? "text-gold" : "text-white"}`}>{c.value}</div>
          <ProgressBar value={c.bar} gold={c.gold} className="mt-3" />
          <div className="mt-2 text-xs text-mute">{c.detail}</div>
          <p className="mt-3 border-t border-line/50 pt-3 text-sm text-ink">{c.reading}</p>
        </div>
      ))}
      {m.top7.length > 0 && (
        <div className="dossier-card p-5 sm:col-span-2 lg:col-span-4">
          <div className="text-xs text-mute">Top 7 por horas</div>
          <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {m.top7.map((g, i) => (
              <li key={g.name} className="flex items-center gap-3">
                <span className="w-5 font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate text-ink">{g.name}</span>
                    <span className="shrink-0 font-mono text-mute">{formatHours(g.minutes)}</span>
                  </div>
                  <ProgressBar value={g.minutes / m.top7[0].minutes} className="mt-1" />
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
