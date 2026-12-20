"use client";

import { formatHours } from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { SteamLink } from "@/components/ui/SteamLink";
import { useDossier } from "@/lib/art";

/** Top 7 por horas como uma estante de pôsteres. */
export function HallOfFame() {
  const { dossier, find } = useDossier();
  const top = dossier.metrics.top7;
  const lib = new Map(dossier.library.map((g) => [g.name, g]));
  if (!top.length) return null;
  const max = top[0].minutes;

  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
      {top.map((t, i) => {
        const game = find(t.name);
        const ach = lib.get(t.name)?.achievements;
        const perfect = !!ach && ach.total > 0 && ach.unlocked === ach.total;
        return (
          <figure
            key={t.name}
            className={`group relative w-40 shrink-0 snap-start sm:w-44 lg:w-auto`}
          >
            <SteamLink appId={game.appId} name={t.name} className="block">
            <div className={`poster aspect-[2/3] ${perfect ? "poster-gold" : ""}`}>
              <Cover game={game} variant="capsule" named className="transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 pt-12">
                <div className="font-display text-xl font-bold text-white">{formatHours(t.minutes)}</div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(t.minutes / max) * 100}%` }} />
                </div>
                {ach && ach.total > 0 && (
                  <div className={`mt-1.5 font-mono text-[11px] ${perfect ? "text-gold" : "text-white/70"}`}>
                    {perfect ? "★ 100% · " : ""}
                    {ach.unlocked}/{ach.total} conquistas
                  </div>
                )}
              </div>
              {perfect && (
                <span className="absolute top-2 right-2 rounded-md bg-gold px-1.5 py-0.5 text-[10px] font-black text-void">
                  100%
                </span>
              )}
            </div>
            <figcaption className="mt-2 flex items-baseline gap-2">
              <span className={`font-display text-2xl leading-none font-black ${i === 0 ? "text-gold" : "text-accent"}`}>
                {i + 1}
              </span>
              <span className="truncate text-sm font-medium text-ink group-hover:text-accent">{t.name}</span>
            </figcaption>
            </SteamLink>
          </figure>
        );
      })}
    </div>
  );
}

/** Sala de troféus: jogos com 100% das conquistas. */
export function TrophyRoom() {
  const { dossier, find } = useDossier();
  const perfect = dossier.metrics.perfectGames;
  // Com os jogos da família já incluídos (conta dona da chave), o aviso não se aplica.
  const note = dossier.source === "steam" && !dossier.familyComplete ? <FamilyNote /> : null;
  if (!perfect.length) return note;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-[radial-gradient(120%_100%_at_50%_0%,rgb(245_158_11/0.14),transparent_60%)] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="font-mono text-[10px] tracking-[0.3em] text-gold">SALA DE TROFÉUS</div>
          <h3 className="font-display mt-1 text-2xl font-bold text-white">
            {perfect.length} {perfect.length === 1 ? "platina" : "platinas"}
          </h3>
        </div>
        <p className="max-w-sm text-sm text-mute">
          {dossier.metrics.perfectWeighty} com 10+ conquistas: quando se apaixona, fecha o jogo inteiro.
        </p>
      </div>
      <div className="no-scrollbar mt-5 flex gap-4 overflow-x-auto pb-2">
        {perfect.map((g) => (
          <figure key={g.name} className="group w-28 shrink-0 sm:w-32">
            <SteamLink appId={find(g.name).appId} name={g.name} className="block">
            <div className="poster poster-gold aspect-[2/3]">
              <Cover game={find(g.name)} variant="capsule" named />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2 pt-8 text-center font-mono text-xs font-bold text-gold">
                ★ {g.achievements.unlocked}/{g.achievements.total}
              </div>
            </div>
            <figcaption className="mt-2 truncate text-xs text-ink group-hover:text-accent">{g.name}</figcaption>
            </SteamLink>
          </figure>
        ))}
      </div>
      {note}
    </div>
  );
}

/**
 * Da Família Steam (biblioteca de outra pessoa), a Steam só entrega a outros sites o que foi
 * jogado nas últimas 2 semanas. Melhor avisar do que deixar parecer que o site leu errado.
 */
function FamilyNote() {
  return (
    <details className="group mt-4 rounded-lg border border-line/70 bg-void/40 px-3 py-2 text-xs text-mute">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 text-ink marker:hidden">
        <span aria-hidden className="text-gold">ⓘ</span>
        Faltou platina? Jogos da Família Steam entram só se jogados há pouco.
        <span aria-hidden className="ml-auto transition group-open:rotate-180">▾</span>
      </summary>
      <p className="pt-1 pb-1 leading-relaxed">
        Dos jogos que você jogou pela biblioteca de alguém da Família Steam, a Steam só mostra a outros sites
        os das últimas 2 semanas (com horas e conquistas). Depois que um aparece aqui, ele fica guardado. Os
        mais antigos, mesmo platinados, entram quando você abrir o jogo de novo. Por isso o total de &quot;jogos completos&quot; do seu perfil na Steam
        pode ser maior que o daqui.
      </p>
    </details>
  );
}
