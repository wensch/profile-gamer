"use client";

import { formatHours, SONGS, type MusicPick } from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { useDossier } from "@/lib/art";
import { TRACKS } from "@/lib/tracks";

/** "Ouça enquanto joga": um cartão por clima, com músicas que abrem no YouTube. */
export function Mixtape({ picks }: { picks: MusicPick[] }) {
  const { find } = useDossier();
  return (
    <div className={`grid gap-5 ${picks.length === 2 ? "md:grid-cols-2" : picks.length > 2 ? "md:grid-cols-3" : ""}`}>
      {picks.map((p) => (
        <article key={p.mood} className="dossier-card flex flex-col overflow-hidden">
          <div className="relative h-32 shrink-0">
            <Cover game={find(p.game)} variant="header" showTitle={false} named />
            <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
            <span className="absolute top-3 left-3 rounded bg-void/85 px-2 py-1 font-mono text-xs font-bold text-accent">
              {TRACKS.find((t) => t.id === p.mood)?.name}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5 pt-3">
            <p className="text-xs text-mute">Ouça enquanto joga</p>
            <h3 className="font-display text-xl leading-tight font-bold text-white">{p.game}</h3>
            <p className="mt-1.5 text-sm text-mute">
              {p.recent && "Jogado nas últimas 2 semanas. "}
              {formatHours(p.minutes)} em {p.games} {p.games === 1 ? "jogo" : "jogos"} nesse clima.
            </p>
            <ul className="mt-4 space-y-2">
              {SONGS[p.mood].map((s) => (
                <li key={s.id}>
                  <a
                    href={`https://www.youtube.com/watch?v=${s.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Ouvir ${s.title}, de ${s.artist}, no YouTube`}
                    className="group flex min-h-12 items-center gap-3 rounded-lg border border-line/60 bg-void/40 px-3 py-2 transition hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-accent" fill="currentColor" aria-hidden>
                      <path d="M7 4.5v15l12-7.5z" />
                    </svg>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white group-hover:text-accent">{s.title}</span>
                      <span className="block truncate text-xs text-mute">{s.artist}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
      <p className="text-xs text-mute md:col-span-full">As músicas abrem no YouTube. Nenhum dado do seu perfil é enviado para lá.</p>
    </div>
  );
}
