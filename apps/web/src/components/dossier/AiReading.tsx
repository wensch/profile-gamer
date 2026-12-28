"use client";

import { SteamLink, steamUrl } from "@/components/ui/SteamLink";
import { useState } from "react";
import { AI_READING_VERSION, type AiReading as Reading, type AiRecommendation } from "@app/core/steam";
import { TRACKS } from "@/lib/tracks";
import { Cover } from "@/components/ui/Cover";
import { useDossier } from "@/lib/art";

export type AiInitial = { reading: Reading; cached: boolean; updatedAt: string } | null;

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; reading: Reading; updatedAt: string };

export function AiReading({
  query,
  initial,
  onReading,
}: {
  query: string;
  initial: AiInitial;
  onReading?: (reading: Reading) => void;
}) {
  const [state, setState] = useState<State>(
    initial ? { kind: "done", reading: initial.reading, updatedAt: initial.updatedAt } : { kind: "idle" },
  );

  async function generate() {
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/steam/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message ?? "Falha ao gerar a leitura.");
      setState({ kind: "done", reading: data.reading, updatedAt: data.updatedAt });
      onReading?.(data.reading);
    } catch (e) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "Falha ao gerar a leitura." });
    }
  }

  if (state.kind !== "done") {
    return (
      <div className="dossier-card relative overflow-hidden p-8 text-center sm:p-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(102_192_244/0.18),transparent_60%)]" />
        <div className="relative mx-auto max-w-xl">
          <div className="font-mono text-xs tracking-[0.3em] text-accent">ANÁLISE POR INTELIGÊNCIA ARTIFICIAL</div>
          <p className="font-display mt-3 text-2xl font-bold text-white sm:text-3xl">
            Que tipo de gamer é este perfil?
          </p>
          <p className="mt-3 text-sm leading-relaxed text-mute">
            A IA lê horas, conquistas, pilares e wishlist e devolve um tipo de gamer com nome próprio, pontos fortes,
            manias, uma provocação e recomendações de jogos que ainda não estão na biblioteca.
          </p>
          <button
            type="button"
            onClick={generate}
            disabled={state.kind === "loading"}
            className="no-print mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-void shadow-[0_0_30px_rgb(102_192_244/0.35)] transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            {state.kind === "loading" ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-void/30 border-t-void" aria-hidden />
                Lendo o perfil…
              </>
            ) : (
              <>✦ Gerar leitura com IA</>
            )}
          </button>
          {state.kind !== "loading" && (
            <p className="no-print mt-3 text-xs text-mute">
              Envia um resumo do perfil, sem o apelido, ao Google.{" "}
              <a href="/privacidade" className="underline underline-offset-2 hover:text-accent">
                Saiba mais
              </a>
            </p>
          )}
          {state.kind === "loading" && (
            <p className="mt-3 text-xs text-mute">Isso leva uns 10 a 20 segundos.</p>
          )}
          {state.kind === "error" && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {state.message}
            </p>
          )}
        </div>
      </div>
    );
  }

  const r = state.reading;
  return (
    <div className="space-y-5">
      <div className="dossier-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative">
          <div className="font-mono text-xs tracking-[0.15em] text-accent sm:tracking-[0.3em]">
            <span className="whitespace-nowrap">TIPO DE GAMER</span>{" "}
            <span className="whitespace-nowrap">
              · LEITURA DA IA DE {new Date(state.updatedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
            </span>
          </div>
          <p className="font-display mt-2 bg-gradient-to-r from-white via-accent to-gold bg-clip-text text-3xl font-black text-transparent sm:text-4xl">
            {r.profileType.name}
          </p>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white">“{r.headline}”</p>
          <p className="mt-3 max-w-3xl leading-relaxed text-ink">{r.profileType.description}</p>
          {r.soundtrack && (
            <p className="mt-4 text-sm text-mute">
              <span className="text-accent">♪ Trilha do seu vídeo:</span>{" "}
              <span className="font-semibold text-white">{TRACKS.find((t) => t.id === r.soundtrack!.id)?.name}</span>
              {r.soundtrack.reason && <> — {r.soundtrack.reason}</>}
            </p>
          )}
          {r.version !== AI_READING_VERSION && (
            <button
              type="button"
              onClick={generate}
              className="no-print mt-4 rounded-md border border-accent/60 px-3 py-1.5 text-xs font-medium text-accent transition hover:bg-accent/10"
            >
              ↻ Atualizar leitura (agora a IA também escolhe a música do vídeo)
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <ListCard title="Pontos fortes" color="#66c0f4" icon="▲" items={r.strengths} />
        <ListCard title="Manias reveladas" color="#c084fc" icon="◆" items={r.quirks} />
      </div>

      {r.roast && (
        <div className="dossier-card border-l-2 border-l-gold p-5">
          <div className="font-mono text-xs tracking-[0.3em] text-gold">PROVOCAÇÃO CARINHOSA</div>
          <p className="mt-2 text-ink italic">{r.roast}</p>
        </div>
      )}

      {r.recommendations.length > 0 && (
        <div>
          <div className="mb-3 text-xs tracking-wide text-mute uppercase">Recomendações fora da biblioteca</div>
          <div
            className={`grid gap-4 sm:grid-cols-2 ${r.recommendations.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
          >
            {r.recommendations.map((rec) => (
              <RecCard key={rec.name} rec={rec} />
            ))}
          </div>
        </div>
      )}

      {r.wishlistPicks.length > 0 && <WishlistPicks picks={r.wishlistPicks} />}

      <p className="text-right font-mono text-xs text-mute">
        Gerado por IA em {new Date(state.updatedAt).toLocaleDateString("pt-BR")}, com os números daquele dia (podem ter mudado) · pode conter imprecisões
      </p>
    </div>
  );
}

function ListCard({ title, color, icon, items }: { title: string; color: string; icon: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="dossier-card p-5">
      <div className="text-xs tracking-wide uppercase" style={{ color }}>
        {title}
      </div>
      <ul className="mt-3 space-y-2.5">
        {items.map((it) => (
          <li key={it} className="flex gap-3 text-sm leading-relaxed text-ink">
            <span className="mt-0.5 shrink-0 text-xs" style={{ color }} aria-hidden>
              {icon}
            </span>
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RecCard({ rec }: { rec: AiRecommendation }) {
  const [failed, setFailed] = useState(false);
  const href = steamUrl(rec.appId, rec.name);
  const body = (
    <>
      <div className="relative aspect-[460/215] overflow-hidden bg-panel-2">
        {rec.image && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={rec.image}
            alt=""
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-4 text-center font-display font-bold text-white/80">
            {rec.name}
          </div>
        )}
        {rec.inWishlist && (
          <span className="absolute top-2 left-2 rounded bg-gold px-1.5 py-0.5 font-mono text-xs font-bold text-void">
            JÁ NA WISHLIST
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="font-display font-bold text-white">{rec.name}</div>
        <p className="mt-1 text-sm leading-relaxed text-mute">{rec.reason}</p>
      </div>
    </>
  );
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="dossier-card group block overflow-hidden transition hover:border-accent/60">
      {body}
    </a>
  );
}

function WishlistPicks({ picks }: { picks: AiRecommendation[] }) {
  const { find } = useDossier();
  return (
    <div className="dossier-card p-5">
      <div className="text-xs tracking-wide text-gold uppercase">Da sua wishlist, jogue primeiro</div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {picks.map((p) => (
          <SteamLink key={p.name} appId={p.appId ?? find(p.name).appId} name={p.name} className="group flex gap-3">
            <div className="relative aspect-[600/900] w-16 shrink-0 overflow-hidden rounded-md">
              <Cover game={find(p.name)} variant="capsule" showTitle={false} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold text-white group-hover:text-accent">{p.name}</div>
              <p className="mt-1 text-xs leading-relaxed text-mute">{p.reason}</p>
            </div>
          </SteamLink>
        ))}
      </div>
    </div>
  );
}
