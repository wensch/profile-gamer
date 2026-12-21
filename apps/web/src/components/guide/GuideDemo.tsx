"use client";

// Passo a passo animado (tipo GIF) do guia /como-encontrar.
// Cada passo tem uma "tela" ilustrativa e simplificada; um ponteiro vai até o elemento marcado
// com data-target. Não reproduz a interface da Steam: é um esquema para orientar o caminho.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type Device = "phone" | "window" | "browser";
export type Pointer = "tap" | "click" | "rightclick" | "none";
export interface DemoFrame {
  screen: ReactNode;
  pointer: Pointer;
  /** Texto da barra de endereço (só no device "browser"). */
  address?: string;
}

const FRAME_MS = 2800;

export function WayCard({
  id,
  tag,
  title,
  hint,
  steps,
  device,
  frames,
}: {
  id: string;
  tag: string;
  title: string;
  hint: string;
  steps: ReactNode[];
  device: Device;
  frames: DemoFrame[];
}) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  // Quem pede menos movimento começa com a animação parada.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  // Só anima enquanto o cartão está na tela.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % frames.length), FRAME_MS);
    return () => clearTimeout(t);
  }, [active, playing, visible, frames.length]);

  return (
    <article ref={rootRef} id={id} className="dossier-card scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">{tag}</span>
        <h3 className="font-display text-lg font-bold text-white">{title}</h3>
      </div>
      <p className="mt-1 text-sm text-mute">{hint}</p>

      <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <ol className="space-y-1.5">
          {steps.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={active === i ? "step" : undefined}
                className={`flex w-full gap-3 rounded-lg px-2.5 py-2 text-left text-sm leading-relaxed transition ${
                  active === i ? "bg-accent/10 text-white" : "text-ink hover:bg-panel-2/60"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold transition ${
                    active === i ? "bg-accent text-void" : "bg-accent/15 text-accent"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 [&_code]:rounded [&_code]:bg-void-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-accent">
                  {s}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <figure className="relative -order-1 sm:order-none" aria-label={`Animação do passo ${active + 1} de ${steps.length}`}>
          <Screen device={device} frame={frames[active]} index={active} />
          <figcaption className="mt-2 flex items-center justify-center gap-3">
            <div className="flex gap-1.5" aria-hidden>
              {frames.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-accent" : "w-1.5 bg-line"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-mute hover:text-accent"
              aria-label={playing ? "Pausar animação" : "Tocar animação"}
            >
              {playing ? "❚❚ Pausar" : "▶ Tocar"}
            </button>
          </figcaption>
        </figure>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Moldura + ponteiro

function Screen({ device, frame, index }: { device: Device; frame: DemoFrame; index: number }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  // Mede onde está o alvo do passo atual e leva o ponteiro até lá.
  useLayoutEffect(() => {
    const box = screenRef.current;
    const target = box?.querySelector<HTMLElement>("[data-target]");
    if (!box || !target) return setPos(null);
    const b = box.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    // Mira o canto de baixo à direita do alvo, para o ponteiro não cobrir o texto.
    const x = t.left + t.width * (t.width > 40 ? 0.8 : 0.5) - b.left;
    const y = t.top + t.height * 0.75 - b.top;
    setPos({ x: (x / b.width) * 100, y: (y / b.height) * 100 });
  }, [index]);

  const body = (
    <div ref={screenRef} className="relative h-full overflow-hidden">
      <div key={index} className="animate-demo h-full">
        {frame.screen}
      </div>
      {pos && frame.pointer !== "none" && <PointerMark kind={frame.pointer} x={pos.x} y={pos.y} index={index} />}
    </div>
  );

  if (device === "phone") {
    return (
      <div className="mx-auto w-[210px] rounded-[30px] border border-line bg-void-2 p-2 shadow-[0_20px_60px_-20px_rgb(26_159_255/0.35)]">
        <div className="mx-auto mb-1.5 h-1.5 w-14 rounded-full bg-line" aria-hidden />
        <div className="aspect-[9/16] overflow-hidden rounded-[22px] bg-void">{body}</div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-void-2 shadow-[0_20px_60px_-20px_rgb(26_159_255/0.35)]">
      <div className="flex items-center gap-1.5 border-b border-line/70 px-3 py-2" aria-hidden>
        <span className="h-2 w-2 rounded-full bg-line" />
        <span className="h-2 w-2 rounded-full bg-line" />
        <span className="h-2 w-2 rounded-full bg-line" />
        {device === "browser" ? (
          <span className="ml-2 min-w-0 flex-1 truncate rounded-md bg-void px-2 py-1 font-mono text-xs text-ink">
            {frame.address ?? "steamcommunity.com"}
          </span>
        ) : (
          <span className="ml-2 font-mono text-xs text-mute">Steam</span>
        )}
      </div>
      <div className="aspect-[16/11] bg-void">{body}</div>
    </div>
  );
}

function PointerMark({ kind, x, y, index }: { kind: Pointer; x: number; y: number; index: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-10 transition-[left,top] duration-700 ease-out motion-reduce:transition-none"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {/* Onda do toque/clique, reinicia a cada passo */}
      <span key={index} className="animate-tap absolute -top-5 -left-5 h-10 w-10 rounded-full border-2 border-gold" />
      {kind === "tap" ? (
        <span className="absolute -top-1 -left-1 h-5 w-5 rounded-full bg-white/55 ring-2 ring-white/30" />
      ) : (
        <>
          <svg viewBox="0 0 16 20" className="absolute top-0 left-0 h-5 w-4 drop-shadow">
            <path d="M1 1v15l4-4 3 7 3-1.4-3-6.6h5.5z" fill="#fff" stroke="#12171f" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          {kind === "rightclick" && (
            <span className="absolute top-5 left-3 rounded bg-gold px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-void">
              botão direito
            </span>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Peças das telas ilustrativas

export function Line({ w = "100%", strong = false }: { w?: string; strong?: boolean }) {
  return <span className={`block h-1.5 rounded-full ${strong ? "bg-ink/50" : "bg-line/70"}`} style={{ width: w }} />;
}

export function Chip({ children, target = false, className = "" }: { children: ReactNode; target?: boolean; className?: string }) {
  return (
    <span
      data-target={target || undefined}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${
        target ? "bg-accent text-void ring-2 ring-accent/40 ring-offset-2 ring-offset-void" : "bg-panel-2 text-ink"
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Avatar({ size = 28 }: { size?: number }) {
  return (
    <span
      className="block shrink-0 rounded-md bg-gradient-to-br from-accent to-accent-2"
      style={{ width: size, height: size }}
    />
  );
}

export function Menu({ items, target, className = "" }: { items: string[]; target: string; className?: string }) {
  return (
    <div className={`absolute z-[5] w-36 rounded-md border border-line bg-panel p-1 shadow-xl ${className}`}>
      {items.map((it) => (
        <div
          key={it}
          data-target={it === target || undefined}
          className={`rounded px-2 py-1 text-xs ${it === target ? "bg-accent text-void font-semibold" : "text-ink"}`}
        >
          {it}
        </div>
      ))}
    </div>
  );
}

/** Última tela de todos os caminhos: colar aqui no Profile Gamer. */
export function PasteHere({ value }: { value: string }) {
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-4">
      <span className="font-display text-[13px] font-bold text-white">Profile Gamer</span>
      <div className="rounded-md border border-accent/60 bg-void-2 px-2 py-2 font-mono text-xs break-all text-accent">
        {value}
        <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-accent align-middle" />
      </div>
      <Chip target className="self-start px-3 py-1.5">
        Gerar dossiê
      </Chip>
    </div>
  );
}
