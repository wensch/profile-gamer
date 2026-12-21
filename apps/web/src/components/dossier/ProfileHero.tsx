"use client";

import { PILLARS } from "@app/core/steam";
import { CountUp } from "@/components/fx/CountUp";
import { CopyButton } from "@/components/ui/CopyButton";
import { useDossier } from "@/lib/art";

// Fuso fixo: servidor e navegador escrevem a mesma hora (sem erro de hidratação).
const fetchedFmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function memberSince(createdAt: number | null, text: string | null): string | null {
  if (createdAt) return `Membro desde ${new Date(createdAt * 1000).getFullYear()}`;
  const year = text?.match(/\d{4}/)?.[0];
  return year ? `Membro desde ${year}` : null;
}

export function ProfileHero() {
  const { dossier, bannerImage } = useDossier();
  const { profile: p, metrics: m, archetype: a } = dossier;
  const since = memberSince(p.createdAt, p.memberSince);
  const primary = PILLARS[a.primary];
  const soul = PILLARS[a.soul];

  const stats = [
    // `hint`: frase curta para quem não é gamer (ex.: a mãe que recebeu o link).
    { label: "Jogos", value: m.totalGames, hint: "na biblioteca" },
    { label: "Horas jogadas", value: Math.round(m.totalMinutes / 60), suffix: "h", hint: "somando todos os jogos" },
    { label: "Na wishlist", value: m.wishlistCount, hint: "lista de desejos" },
    { label: "Platinas", value: m.perfectGames.length, gold: true, hint: "jogos com 100% das conquistas" },
    { label: "Ativação", value: Math.round(m.activationRate * 100), suffix: "%", hint: "dos jogos já foram abertos" },
  ];

  return (
    <section className="relative isolate overflow-hidden border-b border-line/40">
      {/* Banner: arte do jogo mais jogado */}
      <div aria-hidden className="absolute inset-0 -z-10">
        {bannerImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bannerImage} alt="" className="h-full w-full animate-drift object-cover opacity-55" />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(80%_120%_at_70%_0%,rgb(26_159_255/0.35),transparent_60%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-void via-void/75 to-void/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-void/90 via-void/30 to-transparent" />
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-14 pb-8 sm:pt-24">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_minmax(0,440px)]">
          {/* Identidade */}
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-end">
            <div className="relative h-28 w-28 shrink-0 sm:h-36 sm:w-36">
              <div
                aria-hidden
                className="absolute -inset-[3px] rounded-[18px] bg-gradient-to-br from-accent via-accent-2 to-gold shadow-[0_0_40px_-6px_rgb(102_192_244/0.7)]"
              />
              <div className="relative h-full w-full overflow-hidden rounded-[15px] bg-void">
                {p.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.avatarUrl} alt={`Avatar de ${p.personaName}`} className="h-full w-full object-cover" />
                ) : (
                  <div className="font-display flex h-full w-full items-center justify-center bg-gradient-to-br from-panel-2 to-void text-6xl font-bold text-accent">
                    {p.personaName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-void px-2 py-0.5 font-mono text-xs whitespace-nowrap tracking-widest text-accent ring-1 ring-accent/50">
                {dossier.source === "demo" ? "EXEMPLO" : "AO VIVO"}
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                <span className="stamp border-accent/40 bg-void/50 text-accent">Dossiê Nº {p.steamId.slice(-6)}</span>
                {since && <span className="stamp border-line bg-void/50 text-mute">{since}</span>}
                {p.location && <span className="stamp border-line bg-void/50 text-mute">{p.location}</span>}
              </div>
              <h1 className="font-display mt-3 truncate text-5xl leading-none font-bold tracking-tight text-white drop-shadow-[0_4px_20px_rgb(0_0_0/0.6)] sm:text-7xl">
                {p.personaName}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {dossier.source === "demo" ? (
                  <span className="stamp border-gold/50 bg-void/50 text-gold">Perfil fictício de exemplo</span>
                ) : (
                  <>
                    <CopyButton value={p.steamId} className="bg-void/50" />
                    <a
                      href={p.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="no-print inline-flex min-h-11 items-center px-1 text-xs text-mute underline-offset-4 hover:text-accent hover:underline"
                    >
                      Perfil na Steam ↗
                    </a>
                    {/* Os dados passam por caches (Steam, servidor, CDN): mostra de quando são. */}
                    <span className="text-xs text-mute">
                      Dados da Steam de {fetchedFmt.format(new Date(dossier.generatedAt)).replace(",", " às")}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Carta do arquétipo */}
          <div className="relative overflow-hidden rounded-2xl p-[1.5px] [background:linear-gradient(135deg,#f59e0b,#fde68a_30%,#66c0f4_60%,#f59e0b)]">
            <div className="relative overflow-hidden rounded-[15px] bg-void/90 p-5 backdrop-blur-md">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent"
              />
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.3em] text-gold">ARQUÉTIPO GAMER</span>
                <span className="font-mono text-xs text-mute">CARTA ÚNICA</span>
              </div>
              <p className="font-display mt-2 text-2xl leading-tight font-bold text-white sm:text-[28px]">{a.title}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-line/70 bg-panel/60 px-3 py-2">
                  <div className="text-mute">Pilar principal</div>
                  <div className="mt-0.5 font-semibold" style={{ color: primary.color }}>
                    {primary.short}
                  </div>
                </div>
                <div className="rounded-lg border border-line/70 bg-panel/60 px-3 py-2">
                  <div className="text-mute">Alma</div>
                  <div className="mt-0.5 font-semibold" style={{ color: soul.color }}>
                    {soul.short}
                  </div>
                </div>
              </div>
              {a.traits.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {a.traits.map((t) => (
                    <li key={t} className="rounded-full bg-gold/10 px-2.5 py-0.5 text-xs text-gold ring-1 ring-gold/30">
                      {t}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Contadores */}
        <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line/40 ring-1 ring-line/60 sm:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="bg-void/80 px-4 py-4 backdrop-blur-sm last:col-span-2 sm:last:col-span-1">
              <dt className="text-xs tracking-wide text-mute uppercase">{s.label}</dt>
              <dd className={`font-display mt-1 text-3xl font-bold ${s.gold ? "text-gold" : "text-white"}`}>
                <CountUp value={s.value} />
                {s.suffix}
              </dd>
              <dd className="mt-0.5 text-xs leading-snug text-mute">{s.hint}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
