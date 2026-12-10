import { formatHours, type Dossier } from "@app/core/steam";
import { CopyButton } from "@/components/ui/CopyButton";

export function PlayerCard({ dossier }: { dossier: Dossier }) {
  const { profile: p, metrics: m, archetype: a } = dossier;
  const stats = [
    { label: "Jogos na biblioteca", value: m.totalGames.toLocaleString("pt-BR") },
    { label: "Na wishlist", value: m.wishlistCount.toLocaleString("pt-BR") },
    { label: "Horas acumuladas", value: Math.round(m.totalMinutes / 60).toLocaleString("pt-BR") + "h" },
    { label: "Jogos 100%", value: m.perfectGames.length.toLocaleString("pt-BR"), gold: true },
  ];

  return (
    <div className="dossier-card overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-40" aria-hidden>
        <div className="h-1/3 w-full animate-scan bg-gradient-to-b from-transparent via-accent/5 to-transparent" />
      </div>
      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[auto_1fr]">
        <div className="flex items-start gap-5">
          <div className="relative">
            {p.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.avatarUrl}
                alt={`Avatar de ${p.personaName}`}
                className="h-24 w-24 rounded-lg border-2 border-accent/50 object-cover sm:h-28 sm:w-28"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-lg border-2 border-accent/50 bg-gradient-to-br from-panel-2 to-void font-mono text-4xl font-bold text-accent sm:h-28 sm:w-28">
                {p.personaName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="absolute -right-2 -bottom-2 rounded bg-void px-1.5 py-0.5 font-mono text-[10px] text-accent ring-1 ring-accent/40">
              {dossier.source === "demo" ? "DEMO" : "LIVE"}
            </span>
          </div>
          <div className="min-w-0 lg:hidden">
            <Identity dossier={dossier} />
          </div>
        </div>

        <div className="min-w-0">
          <div className="hidden lg:block">
            <Identity dossier={dossier} />
          </div>

          <div className="mt-5 rounded-lg border border-gold/40 bg-gradient-to-r from-gold/10 via-gold/5 to-transparent p-4">
            <div className="font-mono text-[10px] tracking-[0.25em] text-gold/90">ARQUÉTIPO GAMER</div>
            <p className="mt-1 text-xl font-bold text-white sm:text-2xl">“{a.title}”</p>
            {a.traits.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {a.traits.map((t) => (
                  <li key={t} className="rounded-full border border-line bg-void-2/70 px-2.5 py-0.5 text-xs text-ink">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-md border border-line/60 bg-void-2/60 px-3 py-2.5">
                <dt className="text-[11px] text-mute">{s.label}</dt>
                <dd className={`mt-0.5 font-mono text-xl font-semibold ${s.gold ? "text-gold" : "text-white"}`}>
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-mute">
            Top 1: <span className="text-ink">{m.top7[0]?.name ?? "—"}</span>
            {m.top7[0] && <> · {formatHours(m.top7[0].minutes)}</>}
          </p>
        </div>
      </div>
    </div>
  );
}

function Identity({ dossier }: { dossier: Dossier }) {
  const p = dossier.profile;
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="stamp border-accent/40 text-accent">Arquivo Nº {p.steamId.slice(-6)}</span>
        <span className="stamp border-line text-mute">
          {new Date(dossier.generatedAt).toLocaleDateString("pt-BR")}
        </span>
      </div>
      <h1 className="mt-2 truncate text-3xl font-bold text-white sm:text-4xl">{p.personaName}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <CopyButton value={p.steamId} />
        <a
          href={p.profileUrl}
          target="_blank"
          rel="noreferrer"
          className="no-print text-xs text-mute underline-offset-4 hover:text-accent hover:underline"
        >
          Perfil na Steam ↗
        </a>
      </div>
    </div>
  );
}
