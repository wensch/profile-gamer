"use client";

import { formatHours } from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { useDossier } from "@/lib/art";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Top 7 por horas como uma estante de pôsteres. */
export function HallOfFame() {
  const { dossier, find } = useDossier();
  const top = dossier.metrics.top7;
  const lib = new Map(dossier.library.map((g) => [g.name, g]));
  if (!top.length) return null;
  const max = top[0].minutes;

  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-2 pb-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
      {top.map((t, i) => {
        const game = find(t.name);
        const ach = lib.get(t.name)?.achievements;
        const perfect = !!ach && ach.total > 0 && ach.unlocked === ach.total;
        return (
          <figure
            key={t.name}
            className={`group relative w-40 shrink-0 snap-start sm:w-44 lg:w-auto`}
          >
            <div className={`poster aspect-[2/3] ${perfect ? "poster-gold" : ""}`}>
              <Cover game={game} variant="capsule" className="transition duration-500 group-hover:scale-105" />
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
              <span className="truncate text-sm font-medium text-ink">{t.name}</span>
            </figcaption>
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
  const note = dossier.source === "steam" ? <FamilyNote /> : null;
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
          <figure key={g.name} className="w-28 shrink-0 sm:w-32">
            <div className="poster poster-gold aspect-[2/3]">
              <Cover game={find(g.name)} variant="capsule" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2 pt-8 text-center font-mono text-xs font-bold text-gold">
                ★ {g.achievements.unlocked}/{g.achievements.total}
              </div>
            </div>
            <figcaption className="mt-2 truncate text-xs text-ink">{g.name}</figcaption>
          </figure>
        ))}
      </div>
      {note}
    </div>
  );
}

/** Acha o token (JWT) no que a pessoa colou: o valor sozinho ou a página inteira da Steam. */
function extractToken(text: string): string | null {
  return text.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)?.[0] ?? null;
}

/**
 * A chave de API do site não enxerga a Família Steam. A própria pessoa traz os jogos colando o
 * token da sessão dela na Steam: o servidor usa uma vez e descarta (ver lib/family.ts).
 */
function FamilyNote() {
  const { dossier } = useDossier();
  const router = useRouter();
  const familyCount = dossier.library.filter((g) => g.family).length;
  const [text, setText] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "ok" | "error"; message: string }>({
    kind: "idle",
  });

  async function send(action: "import" | "remove") {
    const token = extractToken(text);
    if (!token) {
      setState({ kind: "error", message: 'Não achei o token. Cole a página toda ou só o valor de "webapi_token".' });
      return;
    }
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/steam/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ steamId: dossier.profile.steamId, token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({ kind: "error", message: data.message ?? "Não deu certo. Tente de novo." });
        return;
      }
      setText("");
      setState({
        kind: "ok",
        message:
          action === "remove"
            ? "Jogos da família removidos."
            : data.count
              ? `${data.count} ${data.count === 1 ? "jogo da família incluído" : "jogos da família incluídos"}. Atualizando…`
              : "Nenhum jogo da família jogado por você foi encontrado.",
      });
      router.refresh();
    } catch {
      setState({ kind: "error", message: "Sem conexão. Tente de novo." });
    }
  }

  const busy = state.kind === "busy";
  return (
    <details className="group mt-4 rounded-lg border border-line/70 bg-void/40 px-3 py-2 text-xs text-mute">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 text-ink marker:hidden">
        <span aria-hidden className="text-gold">{familyCount ? "✓" : "ⓘ"}</span>
        {familyCount
          ? `${familyCount} ${familyCount === 1 ? "jogo" : "jogos"} da Família Steam incluídos`
          : "Faltou platina? Inclua os jogos da Família Steam"}
        <span aria-hidden className="ml-auto transition group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-3 pt-1 pb-2 leading-relaxed">
        <p>
          A Steam não mostra a outros sites o que você jogou pela biblioteca da família. Você mesmo pode trazer esses
          jogos, com horas e conquistas, em 3 passos:
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-ink">
          <li>
            No <strong>navegador</strong> (não no app da Steam), entre na sua conta em{" "}
            <a className="text-accent underline" href="https://store.steampowered.com/login/" target="_blank" rel="noreferrer">
              store.steampowered.com
            </a>
            .
          </li>
          <li>
            Abra{" "}
            <a
              className="break-all text-accent underline"
              href="https://store.steampowered.com/pointssummary/ajaxgetasyncconfig"
              target="_blank"
              rel="noreferrer"
            >
              esta página da Steam
            </a>
            , selecione tudo e copie.
          </li>
          <li>Cole aqui embaixo e toque em incluir.</li>
        </ol>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          spellCheck={false}
          autoComplete="off"
          aria-label="Texto copiado da página da Steam"
          placeholder='Cole aqui (algo como {"success":1,"data":{"webapi_token":"eyJ…'
          className="block w-full resize-none rounded-md border border-line bg-void px-3 py-2 font-mono text-[11px] text-ink outline-none [-webkit-text-security:disc] placeholder:text-mute/60 focus:border-accent"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !text.trim()}
            onClick={() => send("import")}
            className="min-h-10 rounded-md bg-accent px-3 text-xs font-semibold text-void transition hover:bg-white disabled:opacity-50"
          >
            {busy ? "Lendo a Steam…" : familyCount ? "Atualizar jogos da família" : "Incluir jogos da família"}
          </button>
          {familyCount > 0 && (
            <button
              type="button"
              disabled={busy || !text.trim()}
              onClick={() => send("remove")}
              className="min-h-10 rounded-md border border-line px-3 text-xs text-ink transition hover:border-danger hover:text-danger disabled:opacity-50"
            >
              Remover
            </button>
          )}
        </div>
        {state.kind === "ok" && <p className="text-accent">{state.message}</p>}
        {state.kind === "error" && <p className="text-danger">{state.message}</p>}
        <p className="text-[11px]">
          🔒 Esse código é um acesso temporário (~24 h) à sua conta Steam. Ele só funciona para o seu próprio dossiê, é
          usado uma vez para ler a lista e é descartado: não fica salvo em lugar nenhum. Guardamos só os jogos, horas e
          data. Se quiser, saia da Steam no navegador depois.
        </p>
      </div>
    </details>
  );
}
