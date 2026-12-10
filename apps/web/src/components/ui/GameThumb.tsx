import { PILLARS, type PillarId } from "@app/core/steam";

/** Capa do jogo quando há appId; senão um monograma com a cor do pilar. */
export function GameThumb({ name, image, pillar }: { name: string; image: string | null; pillar: PillarId }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" loading="lazy" className="h-10 w-[86px] shrink-0 rounded object-cover" />;
  }
  const color = PILLARS[pillar].color;
  const initials = name
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div
      aria-hidden
      className="flex h-10 w-[86px] shrink-0 items-center justify-center rounded font-mono text-xs font-bold"
      style={{ background: `linear-gradient(135deg, ${color}33, ${color}0d)`, color, border: `1px solid ${color}40` }}
    >
      {initials || "?"}
    </div>
  );
}
