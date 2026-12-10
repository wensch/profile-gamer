// Marca do Profile Gamer: o mesmo desenho do <Logo />, para favicon, ícones do app e OG.

export const BRAND = {
  name: "Profile Gamer",
  shortName: "ProfileGamer",
  bg: "#12171f",
  panel: "#1b2838",
  accent: "#66c0f4",
  accent2: "#1a9fff",
};

/**
 * O símbolo: um jogador de perfil (de lado, literalmente) com headset, dentro das cantoneiras de
 * "scan" que o site usa nos cards. Pixel art numa grade 20x20; o dourado marca o fone e o microfone.
 * Legenda: H rosto, S ombros, E concha do fone, B arco do fone, M haste do mic, G ponta do mic, V olho.
 */
const MARK = [
  "....................",
  "......BBBBB.........",
  "....BBHHHHHHH.......",
  "...BHHHHHHHHHHH.....",
  "..BHHHHHHHHHHHHH....",
  "..BHHHHHHHHHHHHHH...",
  ".EEEHHHHHHHHHHHHH...",
  ".EEEHHHHHHHHHVVH....",
  ".EEEHHHHHHHHHHHHH...",
  ".EEEHHHHHHHHHHHHHH..",
  ".EEEHHHHHHHHHHHHHHH.",
  "..M.HHHHHHHHHHHHH...",
  "..M.HHHHHHHHHHHHHH..",
  "..M..HHHHHHHHHHHG...",
  "...MMMMMMMMMMMMHH...",
  "......HHHHHHHHH.....",
  "......HHHHH.........",
  "..SSSSSSSSSSSSSS....",
  ".SSSSSSSSSSSSSSSSS..",
  ".SSSSSSSSSSSSSSSSS..",
];

const MARK_COLORS: Record<string, string> = {
  H: "url(#pg-face)",
  S: "url(#pg-body)",
  E: "#f59e0b",
  B: "#c7d5e0",
  M: "#c7d5e0",
  G: "#f59e0b",
  V: BRAND.bg,
};

/** Lado do quadro do símbolo (viewBox): a grade + 2 de margem para as cantoneiras. */
export const MARK_BOX = MARK.length + 4;

/** Conteúdo do símbolo (sem <svg>): gradientes, cantoneiras e pixels agrupados por cor. */
export function markInner({ brackets = true }: { brackets?: boolean } = {}): string {
  const runs: Record<string, string> = {};
  MARK.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const c = row[x];
      if (c === ".") {
        x++;
        continue;
      }
      let e = x;
      while (e < row.length && row[e] === c) e++;
      runs[c] = (runs[c] ?? "") + `M${x + 2} ${y + 2}h${e - x}v1h-${e - x}z`;
      x = e;
    }
  });
  const V = MARK_BOX;
  const corners = brackets
    ? `<path d="M1.2 5.5V1.2h4.3M${V - 5.5} 1.2H${V - 1.2}v4.3M${V - 1.2} ${V - 5.5}V${V - 1.2}h-4.3M5.5 ${V - 1.2}H1.2v-4.3" fill="none" stroke="${BRAND.accent}" stroke-width="1"/>`
    : "";
  return `<defs>
    <linearGradient id="pg-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4e1ff"/><stop offset="1" stop-color="${BRAND.accent}"/></linearGradient>
    <linearGradient id="pg-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND.accent2}"/><stop offset="1" stop-color="#0d5aa8"/></linearGradient>
  </defs>${corners}${Object.entries(runs)
    .map(([c, d]) => `<path d="${d}" fill="${MARK_COLORS[c]}"/>`)
    .join("")}`;
}

/** SVG do ícone. `pad` = respiro extra em volta (ícones "maskable" precisam de ~20%). */
export function brandSvg({ pad = 0, rounded = true }: { pad?: number; rounded?: boolean } = {}) {
  const V = MARK_BOX;
  const extra = V * pad;
  const full = V + extra * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-extra} ${-extra} ${full} ${full}" shape-rendering="crispEdges">
  <rect x="${-extra}" y="${-extra}" width="${full}" height="${full}" rx="${rounded ? full * 0.21 : 0}" fill="${BRAND.bg}"/>
  ${markInner()}
</svg>`;
}

export function brandDataUri(opts?: Parameters<typeof brandSvg>[0]) {
  return `data:image/svg+xml;base64,${Buffer.from(brandSvg(opts)).toString("base64")}`;
}
