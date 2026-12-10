// Marca do Profile Gamer: o mesmo desenho do <Logo />, para favicon, ícones do app e OG.

export const BRAND = {
  name: "Profile Gamer",
  shortName: "ProfileGamer",
  bg: "#12171f",
  panel: "#1b2838",
  accent: "#66c0f4",
  accent2: "#1a9fff",
};

/** SVG do ícone. `pad` = respiro em volta (ícones "maskable" precisam de ~20%). */
export function brandSvg({ pad = 0.16, rounded = true }: { pad?: number; rounded?: boolean } = {}) {
  const s = 512;
  const inner = s * (1 - pad * 2);
  const k = inner / 32;
  const o = s * pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${BRAND.accent}"/><stop offset="1" stop-color="${BRAND.accent2}"/>
    </linearGradient>
    <radialGradient id="b" cx="0.3" cy="0.2" r="1">
      <stop offset="0" stop-color="${BRAND.panel}"/><stop offset="1" stop-color="${BRAND.bg}"/>
    </radialGradient>
  </defs>
  <rect width="${s}" height="${s}" rx="${rounded ? 112 : 0}" fill="url(#b)"/>
  <g transform="translate(${o} ${o}) scale(${k})" fill="none" stroke="url(#g)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M16 2 28 9v14l-12 7L4 23V9z"/>
    <circle cx="16" cy="16" r="5"/>
    <path d="M16 6v5M16 21v5M6.5 16h4.5M21 16h4.5"/>
  </g>
</svg>`;
}

export function brandDataUri(opts?: Parameters<typeof brandSvg>[0]) {
  return `data:image/svg+xml;base64,${Buffer.from(brandSvg(opts)).toString("base64")}`;
}
