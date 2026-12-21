"use client";

import { formatHours, PILLARS } from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { SteamLink } from "@/components/ui/SteamLink";
import { useDossier } from "@/lib/art";

const WEIGHT_STYLE: Record<string, string> = {
  "Muito Alto": "bg-gold/15 text-gold ring-gold/50",
  Alto: "bg-accent/15 text-accent ring-accent/50",
  "Médio-Alto": "bg-accent-2/15 text-accent-2 ring-accent-2/40",
  Médio: "bg-void-2 text-ink ring-line",
  "Traço Distintivo": "bg-void-2 text-mute ring-line",
};

export function PlayedPillars() {
  const { dossier, find } = useDossier();
  const pillars = dossier.playedPillars.filter((p) => p.id !== "other" && p.minutes >= 60).slice(0, 6);
  if (!pillars.length) return <p className="text-sm text-mute">Sem horas suficientes para identificar pilares.</p>;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {pillars.map((p, i) => {
        const lead = find(p.games[0]?.name ?? "");
        return (
          <article key={p.id} className="group dossier-card overflow-hidden">
            {/* Faixa com a arte do jogo líder do pilar */}
            <div className="relative h-32 overflow-hidden">
              <SteamLink appId={lead.appId} name={lead.name} className="absolute inset-0 block rounded-none">
                <Cover game={lead} variant="hero" showTitle={false} className="transition duration-700 group-hover:scale-105" />
              </SteamLink>
              <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(90deg, ${p.color}cc, ${p.color}33 55%, transparent)` }} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-panel via-panel/30 to-transparent" />
              <div className="pointer-events-none absolute inset-x-5 bottom-3 flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs tracking-[0.15em] text-white/80 sm:tracking-[0.25em]">
                    <span className="whitespace-nowrap">PILAR {String(i + 1).padStart(2, "0")}</span>
                    {i === 0 && <span className="whitespace-nowrap"> · PRINCIPAL</span>}
                  </div>
                  <h3 className="font-display mt-0.5 text-lg leading-tight font-bold text-white drop-shadow">{p.name}</h3>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-display text-2xl font-bold text-white drop-shadow">{formatHours(p.minutes)}</div>
                  <div className="font-mono text-xs text-white/80">{Math.round(p.share * 100)}% das horas</div>
                </div>
              </div>
            </div>
            <div className="p-5 pt-3">
              <p className="text-sm text-mute">{PILLARS[p.id].description}</p>
              <ul className="mt-4 grid grid-cols-5 gap-2">
                {p.games.slice(0, 5).map((g) => {
                  const perfect = !!g.achievements && g.achievements.total > 0 && g.achievements.unlocked === g.achievements.total;
                  return (
                    <li key={g.name} title={`${g.name} · ${formatHours(g.minutes)}`} className="group/game min-w-0">
                      <SteamLink appId={find(g.name).appId} name={g.name} className="block">
                      <div className={`poster aspect-[2/3] rounded-lg ${perfect ? "poster-gold" : ""}`}>
                        <Cover game={find(g.name)} variant="capsule" />
                      </div>
                      <div className="mt-1 truncate text-xs text-ink group-hover/game:text-accent">{g.name}</div>
                      <div className={`font-mono text-xs ${perfect ? "text-gold" : "text-mute"}`}>
                        {formatHours(g.minutes)}
                        {perfect && " ★"}
                      </div>
                      </SteamLink>
                    </li>
                  );
                })}
              </ul>
              {p.gameCount > 5 && <p className="mt-3 text-xs text-mute">+{p.gameCount - 5} jogos neste pilar</p>}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function WishedPillars() {
  const { dossier, find } = useDossier();
  const pillars = dossier.wishedPillars.filter((p) => p.id !== "other").slice(0, 6);
  const other = dossier.wishedPillars.find((p) => p.id === "other");
  if (!pillars.length) return <p className="text-sm text-mute">Wishlist vazia ou sem dados de gênero.</p>;
  return (
    <div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {pillars.map((p) => (
          <article key={p.id} className="dossier-card flex flex-col overflow-hidden">
            <div className="flex h-24 gap-0.5 overflow-hidden">
              {p.examples.slice(0, 4).map((e) => (
                <SteamLink key={e.priority} appId={find(e.name).appId} name={e.name} className="relative block min-w-0 flex-1 rounded-none">
                  <Cover game={find(e.name)} variant="capsule" showTitle={false} />
                </SteamLink>
              ))}
            </div>
            <div className="h-0.5" style={{ background: p.color }} />
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display leading-tight font-bold text-white">{p.name}</h3>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${WEIGHT_STYLE[p.weight]}`}>
                  {p.weight}
                </span>
              </div>
              <div className="mt-1 font-mono text-xs text-mute">{p.count} jogos na lista</div>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.examples.slice(0, 7).map((e) => (
                  <li key={e.priority}>
                    <SteamLink
                      appId={find(e.name).appId}
                      name={e.name}
                      className="relative before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] block rounded-md bg-void-2/80 px-2.5 py-1.5 text-xs text-ink ring-1 ring-line/60 hover:text-accent hover:ring-accent/50"
                    >
                      {e.name} <span className="font-mono text-accent/80">#{e.priority}</span>
                    </SteamLink>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
      {other && other.count > 0 && (
        <p className="mt-3 text-xs text-mute">{other.count} itens da wishlist não se encaixaram em nenhum pilar.</p>
      )}
    </div>
  );
}

/** Top 10 da wishlist como carrossel de capas. */
export function HotRadar() {
  const { dossier, find } = useDossier();
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-2 pb-4">
      {dossier.topWishlist.map((t) => (
        <figure key={t.priority} className="group w-36 shrink-0 snap-start sm:w-40">
          <SteamLink appId={find(t.name).appId} name={t.name} className="block">
          <div className="poster aspect-[2/3]">
            <Cover game={find(t.name)} variant="capsule" className="transition duration-500 group-hover:scale-105" />
            <span className="absolute top-2 left-2 rounded-md bg-void/85 px-1.5 py-0.5 font-mono text-xs font-bold text-accent ring-1 ring-accent/40">
              #{t.priority}
            </span>
            <span
              className={`absolute right-2 bottom-2 rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold ${
                t.priceCents != null ? "bg-accent text-void" : "bg-void/85 text-mute ring-1 ring-line"
              }`}
            >
              {t.priceCents != null
                ? (t.priceCents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                : "Em breve"}
            </span>
          </div>
          <figcaption className="mt-2 truncate text-sm text-ink group-hover:text-accent">{t.name}</figcaption>
          </SteamLink>
        </figure>
      ))}
    </div>
  );
}
