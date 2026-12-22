"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { PILLARS } from "@app/core/steam";
import type { GameRef } from "@/lib/art";

type Variant = "capsule" | "header" | "hero";

function hashHue(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

function pick(game: GameRef, variant: Variant): string | null {
  const a = game.art;
  if (variant === "capsule") return a?.capsule ?? null;
  // A faixa dos pilares tem 128 px de altura e um degradê por cima: o header (460x215, ~40 KB)
  // basta; o library_hero (1920x620, ~360 KB) só como reserva.
  if (variant === "hero") return a?.header ?? game.headerImage ?? a?.hero ?? null;
  return a?.header ?? game.headerImage;
}

/**
 * Capa oficial do jogo. Sem arte (ou se a imagem falhar), desenha um pôster
 * gerado a partir do nome e da cor do pilar, para nunca ficar um buraco.
 */
export function Cover({
  game,
  variant = "capsule",
  className = "",
  showTitle = true,
  named = false,
}: {
  game: GameRef;
  variant?: Variant;
  className?: string;
  showTitle?: boolean;
  /** O nome do jogo já está escrito ao lado (no mesmo link): a imagem fica muda ao leitor de tela. */
  named?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Vinda do cache, a imagem pode terminar antes da hidratação: o onLoad já passou e a capa ficaria invisível.
  const imgRef = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);
  const src = failed ? null : pick(game, variant);
  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      {/* Pôster gerado: aparece enquanto a capa carrega ou quando ela não existe */}
      <Poster game={game} variant={variant} showTitle={showTitle && (!src || !loaded)} decorative={!!src} />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={named ? "" : game.name}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}

function Poster({
  game,
  variant,
  showTitle,
  decorative,
}: {
  game: GameRef;
  variant: Variant;
  showTitle: boolean;
  decorative: boolean;
}) {
  const color = PILLARS[game.pillar].color;
  const hue = hashHue(game.name);
  return (
    <div
      // Com a capa de verdade, quem dá o nome ao leitor de tela é a <img>.
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : game.name}
      aria-hidden={decorative || undefined}
      className={`poster-art absolute inset-0 flex overflow-hidden ${variant === "capsule" ? "items-end" : "items-center"}`}
      // Gradiente na classe .poster-art (globals.css): por capa só vão a cor e o tom.
      style={{ "--h": hue, "--c": color } as CSSProperties}
    >
      <div
        aria-hidden
        className="poster-lines absolute inset-0 opacity-[0.15]"
      />
      <div aria-hidden className="absolute top-0 left-0 h-full w-1" style={{ background: color }} />
      {showTitle && (
        <span
          className={`font-display relative line-clamp-4 px-3 pb-3 leading-tight font-bold text-white/90 ${
            variant === "capsule" ? "text-base" : "text-sm"
          }`}
        >
          {game.name}
        </span>
      )}
    </div>
  );
}
