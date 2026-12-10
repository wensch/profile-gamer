import { formatHours, PILLARS, type Dossier } from "@app/core/steam";
import { ProgressBar } from "@/components/ui/ProgressBar";

const WEIGHT_STYLE: Record<string, string> = {
  "Muito Alto": "border-gold/60 text-gold bg-gold/10",
  Alto: "border-accent/60 text-accent bg-accent/10",
  "Médio-Alto": "border-accent-2/50 text-accent-2 bg-accent-2/10",
  Médio: "border-line text-ink bg-void-2",
  "Traço Distintivo": "border-line text-mute bg-void-2",
};

export function PlayedPillars({ dossier }: { dossier: Dossier }) {
  const pillars = dossier.playedPillars.filter((p) => p.id !== "other" && p.minutes >= 60).slice(0, 6);
  if (!pillars.length) return <p className="text-sm text-mute">Sem horas suficientes para identificar pilares.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {pillars.map((p, i) => (
        <article key={p.id} className="dossier-card p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-[11px] tracking-widest" style={{ color: p.color }}>
                PILAR {String(i + 1).padStart(2, "0")}
                {i === 0 && " · PRINCIPAL"}
              </div>
              <h3 className="mt-1 font-semibold text-white">{p.name}</h3>
            </div>
            <div className="text-right">
              <div className="font-mono text-lg font-bold text-white">{formatHours(p.minutes)}</div>
              <div className="font-mono text-xs text-mute">{Math.round(p.share * 100)}% das horas</div>
            </div>
          </div>
          <ProgressBar value={p.share} color={p.color} className="mt-3" />
          <p className="mt-3 text-sm text-mute">{PILLARS[p.id].description}</p>
          <ul className="mt-3 space-y-1.5">
            {p.games.slice(0, 5).map((g) => {
              const perfect = g.achievements && g.achievements.total > 0 && g.achievements.unlocked === g.achievements.total;
              return (
                <li key={g.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate text-ink">{g.name}</span>
                  <span className="flex shrink-0 items-center gap-2 font-mono text-xs">
                    {g.achievements && (
                      <span className={perfect ? "rounded px-1 text-gold ring-1 ring-gold/50" : "text-mute"}>
                        {perfect ? "★ " : ""}
                        {g.achievements.unlocked}/{g.achievements.total}
                      </span>
                    )}
                    <span className="text-mute">{formatHours(g.minutes)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {p.gameCount > 5 && <p className="mt-2 text-xs text-mute">+{p.gameCount - 5} jogos neste pilar</p>}
        </article>
      ))}
    </div>
  );
}

export function WishedPillars({ dossier }: { dossier: Dossier }) {
  const pillars = dossier.wishedPillars.filter((p) => p.id !== "other").slice(0, 6);
  const other = dossier.wishedPillars.find((p) => p.id === "other");
  if (!pillars.length) return <p className="text-sm text-mute">Wishlist vazia ou sem dados de gênero.</p>;
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pillars.map((p) => (
          <article key={p.id} className="dossier-card flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-white">{p.name}</h3>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${WEIGHT_STYLE[p.weight]}`}>
                {p.weight}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-mute">{p.count} jogos na lista</div>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {p.examples.slice(0, 8).map((e) => (
                <li
                  key={e.priority}
                  className="rounded border border-line/60 bg-void-2/70 px-2 py-0.5 text-xs text-ink"
                  title={`Prioridade #${e.priority}`}
                >
                  {e.name} <span className="font-mono text-mute">#{e.priority}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-3">
              <ProgressBar value={p.count / (pillars[0]?.count || 1)} color={p.color} />
            </div>
          </article>
        ))}
      </div>
      {other && other.count > 0 && (
        <p className="mt-3 text-xs text-mute">
          {other.count} itens da wishlist ficaram sem pilar
          {dossier.source === "demo" ? " (o modo demo não tem as tags da Steam; perfis reais são classificados por tags)." : "."}
        </p>
      )}
    </div>
  );
}
