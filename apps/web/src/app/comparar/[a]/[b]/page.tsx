import type { Metadata } from "next";
import { headers } from "next/headers";
import { cache } from "react";
import { CompareShare } from "@/components/compare/CompareShare";
import { ErrorState } from "@/components/dossier/ErrorState";
import { compareDossiers, compareShareText, formatHours, plural, safeDecode, type Dossier } from "@app/core/steam";
import { getDossier, SteamError } from "@/lib/steam";

export const maxDuration = 60;

type Props = { params: Promise<{ a: string; b: string }> };

type Loaded = { dossier: Dossier } | { error: { code: string; message: string } };

async function one(slug: string): Promise<Loaded> {
  try {
    return { dossier: await getDossier(safeDecode(slug)) };
  } catch (e) {
    if (e instanceof SteamError) return { error: { code: e.code, message: e.message } };
    throw e;
  }
}

// Deduplica entre generateMetadata e a página.
type Pair = { a: Dossier; b: Dossier } | { failed: { code: string; message: string }; who: "a" | "b" };

const load = cache(async (a: string, b: string): Promise<Pair> => {
  // Em sequência: se o primeiro falhar (link errado, limite), não gasta a consulta do segundo.
  const ra = await one(a);
  if (!("dossier" in ra)) return { failed: ra.error, who: "a" };
  const rb = await one(b);
  if (!("dossier" in rb)) return { failed: rb.error, who: "b" };
  return { a: ra.dossier, b: rb.dossier };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { a, b } = await params;
  const r = await load(a, b);
  if ("failed" in r)
    return {
      title: "Comparação indisponível",
      robots: { index: false, follow: false },
    };
  const c = compareDossiers(r.a, r.b);
  const title = `${r.a.profile.personaName} x ${r.b.profile.personaName}`;
  const description = `${c.affinity}% de afinidade gamer · ${c.verdict} · ${plural(c.commonCount, "jogo", "jogos")} em comum`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title: `${title} · Dossiê Gamer`, description },
    twitter: { card: "summary", title: `${title} · Dossiê Gamer`, description },
  };
}

function Avatar({ d }: { d: Dossier }) {
  const p = d.profile;
  return (
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line sm:h-20 sm:w-20">
      {p.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.avatarUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="font-display flex h-full w-full items-center justify-center bg-panel-2 text-3xl font-bold text-accent">
          {p.personaName.slice(0, 1).toUpperCase()}
        </div>
      )}
    </div>
  );
}

function Side({ d, slug, align }: { d: Dossier; slug: string; align: "left" | "right" }) {
  return (
    <a
      href={`/p/${encodeURIComponent(slug)}`}
      className={`flex min-w-0 flex-col gap-2 ${align === "right" ? "items-end text-right" : "items-start"} hover:[&_.nm]:text-accent`}
    >
      <Avatar d={d} />
      <span className="nm block max-w-full truncate text-base font-bold text-white transition">
        {d.profile.personaName}
      </span>
      <span className="text-xs text-mute">“{d.archetype.title}”</span>
    </a>
  );
}

export default async function ComparePage({ params }: Props) {
  const { a, b } = await params;
  const r = await load(a, b);
  if ("failed" in r) {
    return (
      <>
        <p className="mx-auto max-w-2xl px-4 pt-10 text-sm text-mute">
          {r.who === "a" ? "Não consegui abrir o seu perfil." : "Não consegui abrir o perfil do amigo."}
        </p>
        <ErrorState code={r.failed.code} message={r.failed.message} />
      </>
    );
  }

  const c = compareDossiers(r.a, r.b);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `${proto}://${host}`;
  const url = `${origin}/comparar/${encodeURIComponent(safeDecode(a))}/${encodeURIComponent(safeDecode(b))}`;
  const nameA = r.a.profile.personaName;
  const nameB = r.b.profile.personaName;

  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-8 md:py-12">
      <section className="dossier-card p-5 sm:p-8">
        <span className="stamp">Eu x amigo</span>
        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Side d={r.a} slug={safeDecode(a)} align="left" />
          <span className="font-display text-2xl font-bold text-mute">x</span>
          <Side d={r.b} slug={safeDecode(b)} align="right" />
        </div>
        <div className="mt-8 text-center">
          <p className="font-display text-6xl font-bold text-accent">{c.affinity}%</p>
          <p className="mt-1 text-sm tracking-wide text-ink uppercase">de afinidade gamer</p>
          <h1 className="mt-3 text-2xl font-bold text-white">{c.verdict}</h1>
          <p className="mt-2 text-sm text-mute">
            {c.commonCount
              ? `${plural(c.commonCount, "jogo", "jogos")} em comum`
              : "Nenhum jogo em comum na biblioteca"}
          </p>
        </div>
        <div className="mt-6">
          <CompareShare url={url} text={compareShareText(r.a, r.b, c)} />
        </div>
      </section>

      <section aria-labelledby="placar">
        <h2 id="placar" className="mb-3 text-lg font-bold text-white">
          Placar
        </h2>
        <div className="dossier-card divide-y divide-line/50">
          {c.rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 text-sm">
              <span className={`font-mono ${row.winner === "a" ? "font-bold text-accent" : "text-ink"}`}>{row.a}</span>
              <span className="text-center text-xs text-mute">{row.label}</span>
              <span className={`text-right font-mono ${row.winner === "b" ? "font-bold text-accent" : "text-ink"}`}>
                {row.b}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-2 flex justify-between text-xs text-mute">
          <span className="truncate">← {nameA}</span>
          <span className="truncate">{nameB} →</span>
        </p>
      </section>

      {c.pillars.length > 0 && (
        <section aria-labelledby="pilares">
          <h2 id="pilares" className="mb-1 text-lg font-bold text-white">
            Onde cada um passa o tempo
          </h2>
          <p className="mb-3 text-xs text-mute">Parte das horas de cada um em cada tipo de jogo.</p>
          <div className="dossier-card space-y-4 p-4">
            {c.pillars.map((p) => (
              <div key={p.id}>
                <p className="mb-1 text-xs font-medium text-ink">{p.name}</p>
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className="flex h-3 justify-end overflow-hidden rounded-full bg-void-2"
                    title={`${nameA}: ${Math.round(p.a * 100)}%`}
                  >
                    <div className="h-full rounded-full" style={{ width: `${p.a * 100}%`, background: p.color }} />
                  </div>
                  <div
                    className="h-3 overflow-hidden rounded-full bg-void-2"
                    title={`${nameB}: ${Math.round(p.b * 100)}%`}
                  >
                    <div className="h-full rounded-full" style={{ width: `${p.b * 100}%`, background: p.color }} />
                  </div>
                </div>
                <div className="mt-0.5 grid grid-cols-2 gap-2 font-mono text-xs text-mute">
                  <span className="text-right">{Math.round(p.a * 100)}%</span>
                  <span>{Math.round(p.b * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {c.common.length > 0 && (
        <section aria-labelledby="comum">
          <h2 id="comum" className="mb-3 text-lg font-bold text-white">
            Jogos em comum
          </h2>
          <ul className="dossier-card divide-y divide-line/50">
            {c.common.map((g) => (
              <li
                key={g.appId ?? g.name}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 text-sm"
              >
                <span className="w-14 font-mono text-xs text-ink">{formatHours(g.a)}</span>
                <span className="min-w-0 truncate text-center text-white">{g.name}</span>
                <span className="w-14 text-right font-mono text-xs text-ink">{formatHours(g.b)}</span>
              </li>
            ))}
          </ul>
          {c.commonCount > c.common.length && (
            <p className="mt-2 text-center text-xs text-mute">
              Mostrando os {c.common.length} que os dois mais jogaram, de {c.commonCount}.
            </p>
          )}
        </section>
      )}

      <p className="text-center">
        <a href="/" className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
          Ver outro perfil
        </a>
      </p>
    </main>
  );
}
