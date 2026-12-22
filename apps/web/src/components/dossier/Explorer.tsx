"use client";

import { flushSync } from "react-dom";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  formatBRL,
  formatHours,
  normalizeTitle,
  PILLARS,
  PILLAR_ORDER,
  priceBandOf,
  type Dossier,
  type PillarId,
} from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { SteamLink } from "@/components/ui/SteamLink";
import { ProgressBar } from "@/components/ui/ProgressBar";

type Tab = "library" | "wishlist";
type LibFilter = "all" | "played" | "backlog" | "perfect" | "demos";
type LibSort = "hours" | "achievements" | "name";
type WishFilter = "all" | "released" | "unreleased" | "free" | "upTo50" | "50to150" | "aaa" | "discount";
type WishSort = "priority" | "priceAsc" | "priceDesc" | "name";

const PAGE = 60;
// Antes de o explorador chegar perto da tela, só os primeiros (HTML e hidratação menores).
const FIRST = 12;
const DEMO_RE = /(\bdemo\b|\bprologue\b|pr[oó]logo|\bplaytest\b)/i;

function Chip<T extends string>({ value, current, onClick, children }: { value: T; current: T; onClick: (v: T) => void; children: ReactNode }) {
  const active = value === current;
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      aria-pressed={active}
      className={`relative before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] rounded-full border px-3 py-1 text-xs transition ${
        active ? "border-accent bg-accent/15 text-accent" : "border-line text-mute hover:border-accent/50 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function Explorer({
  dossier,
  totals,
  partial = false,
  failed = false,
  onNeedFull,
}: {
  dossier: Dossier;
  /** Totais reais das listas (a página pode ter chegado só com parte delas). */
  totals: { library: number; wishlist: number };
  /** true enquanto as listas completas não chegaram. */
  partial?: boolean;
  failed?: boolean;
  onNeedFull?: () => void;
}) {
  const [tab, setTab] = useState<Tab>(totals.library ? "library" : "wishlist");
  const root = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  // Busca as listas completas quando o explorador está chegando na tela.
  useEffect(() => {
    // Depois de uma falha, só tenta de novo pelo botão (sem repetir sozinho).
    if (!partial || failed || !onNeedFull || !root.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          onNeedFull();
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(root.current);
    return () => io.disconnect();
  }, [partial, failed, onNeedFull]);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(normalizeTitle(query));
  const [pillar, setPillar] = useState<PillarId | "all">("all");
  const [libFilter, setLibFilter] = useState<LibFilter>("all");
  const [libSort, setLibSort] = useState<LibSort>("hours");
  const [wishFilter, setWishFilter] = useState<WishFilter>("all");
  const [wishSort, setWishSort] = useState<WishSort>("priority");
  const [limit, setLimit] = useState(PAGE);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !root.current) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), {
      rootMargin: "1200px 0px",
    });
    io.observe(root.current);
    // Imprimir/salvar PDF direto do topo também leva a lista. flushSync: o navegador tira o
    // retrato da impressão logo depois do beforeprint, sem esperar o React.
    const all = () => flushSync(() => setNear(true));
    window.addEventListener("beforeprint", all);
    return () => {
      io.disconnect();
      window.removeEventListener("beforeprint", all);
    };
  }, [near]);
  const shown = near ? limit : Math.min(limit, FIRST);
  const [view, setView] = useState<"grid" | "list">("grid");

  const library = useMemo(() => {
    let list = dossier.library;
    if (q) list = list.filter((g) => normalizeTitle(g.name).includes(q));
    if (pillar !== "all") list = list.filter((g) => g.pillar === pillar);
    if (libFilter === "played") list = list.filter((g) => g.minutes > 0);
    if (libFilter === "backlog") list = list.filter((g) => g.minutes === 0);
    if (libFilter === "perfect")
      list = list.filter((g) => g.achievements && g.achievements.total > 0 && g.achievements.unlocked === g.achievements.total);
    if (libFilter === "demos") list = list.filter((g) => DEMO_RE.test(g.name));
    const ratio = (g: (typeof list)[number]) => (g.achievements?.total ? g.achievements.unlocked / g.achievements.total : -1);
    return [...list].sort((a, b) =>
      libSort === "hours"
        ? b.minutes - a.minutes || a.name.localeCompare(b.name)
        : libSort === "achievements"
          ? ratio(b) - ratio(a) || (b.achievements?.total ?? 0) - (a.achievements?.total ?? 0)
          : a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [dossier.library, q, pillar, libFilter, libSort]);

  const wishlist = useMemo(() => {
    let list = dossier.wishlist;
    if (q) list = list.filter((w) => normalizeTitle(w.name).includes(q));
    if (pillar !== "all") list = list.filter((w) => w.pillar === pillar);
    if (wishFilter === "released") list = list.filter((w) => priceBandOf(w) !== "unreleased");
    else if (wishFilter === "unreleased") list = list.filter((w) => priceBandOf(w) === "unreleased");
    else if (wishFilter === "discount") list = list.filter((w) => w.discountPct > 0);
    else if (wishFilter !== "all") list = list.filter((w) => priceBandOf(w) === wishFilter);
    const price = (w: (typeof list)[number]) => w.priceCents ?? Number.POSITIVE_INFINITY;
    return [...list].sort((a, b) =>
      wishSort === "priority"
        ? a.priority - b.priority
        : wishSort === "priceAsc"
          ? price(a) - price(b)
          : wishSort === "priceDesc"
            ? (b.priceCents ?? -1) - (a.priceCents ?? -1)
            : a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [dossier.wishlist, q, pillar, wishFilter, wishSort]);

  const rows = tab === "library" ? library : wishlist;
  const usedPillars = useMemo(() => {
    const src = tab === "library" ? dossier.library : dossier.wishlist;
    const set = new Set(src.map((g) => g.pillar));
    return PILLAR_ORDER.filter((p) => set.has(p));
  }, [tab, dossier.library, dossier.wishlist]);

  const reset = () => setLimit(PAGE);

  return (
    <div ref={root} className="dossier-card p-4 sm:p-5">
      {/* Botões de alternar (aria-pressed), como os filtros: o conteúdo muda logo abaixo. */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lista">
        {(
          [
            ["library", `Biblioteca (${totals.library})`],
            ["wishlist", `Wishlist (${totals.wishlist})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id);
              setPillar("all");
              // A busca de uma aba não vale na outra (o número da aba mostra o total).
              setQuery("");
              reset();
            }}
            className={`min-h-11 rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === id ? "bg-accent text-void" : "bg-void-2 text-mute hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
        <div className="ml-auto flex rounded-md bg-void-2 p-0.5" role="group" aria-label="Visualização">
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`relative before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] rounded px-2.5 py-1.5 text-xs ${view === v ? "bg-panel-2 text-white" : "text-mute hover:text-ink"}`}
            >
              {v === "grid" ? "▦ Capas" : "☰ Lista"}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              reset();
            }}
            enterKeyHint="search"
            // No celular, Enter fecha o teclado e leva até a lista (que fica abaixo dos filtros).
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.currentTarget.blur();
              results.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            placeholder="Buscar jogo…"
            aria-label="Buscar jogo"
            className="h-10 w-full rounded-md border border-line bg-void-2 px-3 text-sm text-white placeholder:text-mute/60 focus:border-accent focus:outline-none"
          />
          {/* No celular a lista fica bem abaixo dos filtros: o retorno aparece colado no campo. */}
          {query.trim() && !partial && (
            <p className="mt-1.5 text-xs text-mute sm:hidden" aria-hidden>
              {rows.length ? `${rows.length === 1 ? "1 resultado" : `${rows.length} resultados`} · veja abaixo dos filtros ↓` : "Nada encontrado"}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tab === "library" ? (
          <>
            {(
              [
                ["all", "Todos"],
                ["played", "Jogados"],
                ["backlog", "Nunca jogados"],
                ["perfect", "★ Platinados"],
                ["demos", "Demos"],
              ] as const
            ).map(([v, l]) => (
              <Chip key={v} value={v} current={libFilter} onClick={(x) => (setLibFilter(x), reset())}>
                {l}
              </Chip>
            ))}
            <select
              value={libSort}
              onChange={(e) => setLibSort(e.target.value as LibSort)}
              aria-label="Ordenar biblioteca"
              className="ml-auto h-11 rounded-md border border-line bg-void-2 px-2 text-sm text-ink"
            >
              <option value="hours">Mais horas</option>
              <option value="achievements">% conquistas</option>
              <option value="name">Nome (A–Z)</option>
            </select>
          </>
        ) : (
          <>
            {(
              [
                ["all", "Todos"],
                ["released", "Lançados"],
                ["unreleased", "Não lançados"],
                ["free", "Gratuitos"],
                ["upTo50", "Até R$ 50"],
                ["50to150", "R$ 50–150"],
                ["aaa", "> R$ 150"],
                ["discount", "Em promoção"],
              ] as const
            ).map(([v, l]) => (
              <Chip key={v} value={v} current={wishFilter} onClick={(x) => (setWishFilter(x), reset())}>
                {l}
              </Chip>
            ))}
            <select
              value={wishSort}
              onChange={(e) => setWishSort(e.target.value as WishSort)}
              aria-label="Ordenar wishlist"
              className="ml-auto h-11 rounded-md border border-line bg-void-2 px-2 text-sm text-ink"
            >
              <option value="priority">Prioridade</option>
              <option value="priceAsc">Menor preço</option>
              <option value="priceDesc">Maior preço</option>
              <option value="name">Nome (A–Z)</option>
            </select>
          </>
        )}
      </div>

      {usedPillars.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip value="all" current={pillar} onClick={(x) => (setPillar(x), reset())}>
            Todos os pilares
          </Chip>
          {usedPillars.map((p) => (
            <Chip key={p} value={p} current={pillar} onClick={(x) => (setPillar(x), reset())}>
              <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: PILLARS[p].color }} />
              {PILLARS[p].short}
            </Chip>
          ))}
        </div>
      )}

      <div ref={results} className={`mt-4 scroll-mt-24 text-xs text-mute ${partial ? "no-print" : ""}`} aria-live="polite">
        {partial ? (
          failed ? (
            <>
              Não deu para carregar a lista completa.{" "}
              <button type="button" onClick={onNeedFull} className="text-accent underline">
                Tentar de novo
              </button>
            </>
          ) : (
            "Carregando a lista completa…"
          )
        ) : (
          rows.length === 1 ? "1 resultado" : `${rows.length} resultados`
        )}
      </div>

      {!partial && rows.length === 0 && (
        <div className="mt-6 rounded-lg border border-dashed border-line p-6 text-center text-sm text-mute">
          {query.trim() ? <>Nada encontrado para “{query.trim()}”.</> : <>Nenhum jogo com esses filtros.</>}
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPillar("all");
              setLibFilter("all");
              setWishFilter("all");
              reset();
            }}
            className="mx-auto mt-3 block min-h-11 rounded-md border border-accent/60 px-4 py-2 text-sm font-medium text-accent transition hover:bg-accent/10"
          >
            Limpar busca e filtros
          </button>
        </div>
      )}

      {view === "grid" ? (
        <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
          {tab === "library"
            ? library.slice(0, shown).map((g, i) => {
                const ach = g.achievements;
                const perfect = !!ach && ach.total > 0 && ach.unlocked === ach.total;
                return (
                  <li key={`${g.appId ?? g.name}-${i}`} className="group min-w-0" title={g.name}>
                    <SteamLink appId={g.appId} name={g.name} className="block">
                    <div className={`poster aspect-[2/3] rounded-lg ${perfect ? "poster-gold" : ""} ${g.minutes ? "" : "opacity-70 grayscale-[35%]"}`}>
                      <Cover game={g} variant="capsule" named className="transition duration-500 group-hover:scale-105" />
                      <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 font-mono text-xs text-white">
                        {g.minutes ? formatHours(g.minutes) : "0h"}
                      </span>
                      {perfect && (
                        <span className="absolute top-1 right-1 rounded bg-gold px-1 text-xs font-black text-void">100%</span>
                      )}
                    </div>
                    <div className="mt-1 truncate text-xs text-ink group-hover:text-accent">{g.name}</div>
                  </SteamLink>
                  </li>
                );
              })
            : wishlist.slice(0, shown).map((w) => {
                const band = priceBandOf(w);
                return (
                  <li key={`${w.appId ?? w.name}-${w.priority}`} className="group min-w-0" title={w.name}>
                    <SteamLink appId={w.appId} name={w.name} className="block">
                    <div className="poster aspect-[2/3] rounded-lg">
                      <Cover game={w} variant="capsule" named className="transition duration-500 group-hover:scale-105" />
                      <span className="absolute top-1 left-1 rounded bg-black/80 px-1 font-mono text-xs text-accent">
                        #{w.priority}
                      </span>
                      <span
                        className={`absolute right-1 bottom-1 rounded px-1 font-mono text-xs ${
                          band === "unreleased" ? "bg-black/80 text-mute" : "bg-accent text-void"
                        }`}
                      >
                        {band === "unreleased" ? "Em breve" : band === "free" ? "Grátis" : formatBRL(w.priceCents)}
                      </span>
                      {w.discountPct > 0 && (
                        <span className="absolute top-1 right-1 rounded bg-green-500 px-1 text-xs font-bold text-void">
                          -{w.discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate text-xs text-ink group-hover:text-accent">{w.name}</div>
                  </SteamLink>
                  </li>
                );
              })}
        </ul>
      ) : (
      <ul className="mt-2 divide-y divide-line/40">
        {tab === "library"
          ? library.slice(0, shown).map((g, i) => {
              const ach = g.achievements;
              const perfect = ach && ach.total > 0 && ach.unlocked === ach.total;
              return (
                <li key={`${g.appId ?? g.name}-${i}`}>
                  <SteamLink appId={g.appId} name={g.name} className="group flex items-center gap-3 py-2.5 hover:bg-white/[0.03]">
                  <div className="h-10 w-[86px] shrink-0 overflow-hidden rounded"><Cover game={g} variant="header" showTitle={false} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm text-white group-hover:text-accent">{g.name}</span>
                      {perfect && <span className="rounded bg-gold/15 px-1.5 text-xs font-bold text-gold ring-1 ring-gold/50">100%</span>}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-mute">
                      <span style={{ color: PILLARS[g.pillar].color }}>●</span>
                      {PILLARS[g.pillar].short}
                      {ach && ach.total > 0 && (
                        <span className="hidden w-28 sm:block">
                          <ProgressBar value={ach.unlocked / ach.total} gold={!!perfect} />
                        </span>
                      )}
                      {ach && ach.total > 0 && <span className="font-mono">{ach.unlocked}/{ach.total}</span>}
                    </div>
                  </div>
                  <span className={`shrink-0 font-mono text-sm ${g.minutes ? "text-ink" : "text-mute/60"}`}>
                    {g.minutes ? formatHours(g.minutes) : "0h"}
                  </span>
                  </SteamLink>
                </li>
              );
            })
          : wishlist.slice(0, shown).map((w) => {
              const band = priceBandOf(w);
              return (
                <li key={`${w.appId ?? w.name}-${w.priority}`}>
                  <SteamLink appId={w.appId} name={w.name} className="group flex items-center gap-3 py-2.5 hover:bg-white/[0.03]">
                  <span className="w-10 shrink-0 text-right font-mono text-xs text-accent">#{w.priority}</span>
                  <div className="h-10 w-[86px] shrink-0 overflow-hidden rounded"><Cover game={w} variant="header" showTitle={false} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-white group-hover:text-accent">{w.name}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-mute">
                      <span style={{ color: PILLARS[w.pillar].color }}>●</span>
                      {PILLARS[w.pillar].short}
                      {w.reviewPercent != null && <span>· {w.reviewPercent}% positivas</span>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {band === "unreleased" ? (
                      <span className="rounded border border-line px-1.5 py-0.5 text-xs text-mute">
                        {w.releaseLabel ?? "Não lançado"}
                      </span>
                    ) : band === "free" ? (
                      <span className="text-sm text-green-400">Gratuito</span>
                    ) : (
                      <>
                        <div className="font-mono text-sm text-ink">{formatBRL(w.priceCents)}</div>
                        {w.discountPct > 0 && (
                          <div className="font-mono text-xs text-green-400">-{w.discountPct}%</div>
                        )}
                      </>
                    )}
                  </div>
                  </SteamLink>
                </li>
              );
            })}
      </ul>
      )}

      {near && rows.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE * 2)}
          className="no-print mt-4 w-full rounded-md border border-line py-2.5 text-sm text-mute transition hover:border-accent hover:text-accent"
        >
          Mostrar mais ({rows.length - limit} restantes)
        </button>
      )}
    </div>
  );
}
