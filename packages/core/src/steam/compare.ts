import { formatBRL, formatHours, plural } from "./analyze";
import type { Dossier, PillarId } from "./types";

/** Uma linha do placar "eu x amigo". `winner`: quem leva a linha (null = empate ou não se aplica). */
export interface CompareRow {
  label: string;
  a: string;
  b: string;
  winner: "a" | "b" | null;
}

export interface ComparePillar {
  id: PillarId;
  name: string;
  color: string;
  a: number; // 0..1 das horas de cada um
  b: number;
}

export interface CommonGame {
  name: string;
  appId: number | null;
  a: number; // minutos
  b: number;
}

export interface Comparison {
  rows: CompareRow[];
  pillars: ComparePillar[];
  common: CommonGame[];
  commonCount: number;
  /** 0..100: quão parecido é o jeito de jogar (horas por pilar). */
  affinity: number;
  verdict: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

function row(label: string, a: number, b: number, fmt: (n: number) => string, higherWins = true): CompareRow {
  const winner = a === b ? null : a > b === higherWins ? "a" : "b";
  return { label, a: fmt(a), b: fmt(b), winner };
}

function gameKey(g: { appId: number | null; name: string }): string {
  return g.appId != null ? `#${g.appId}` : g.name.trim().toLowerCase();
}

/** Compara dois dossiês completos (A = quem compara, B = o amigo). Puro: não busca nada. */
export function compareDossiers(a: Dossier, b: Dossier): Comparison {
  const ma = a.metrics;
  const mb = b.metrics;
  const rows: CompareRow[] = [
    row("Horas jogadas", ma.totalMinutes, mb.totalMinutes, formatHours),
    row("Jogos na conta", ma.totalGames, mb.totalGames, (n) => n.toLocaleString("pt-BR")),
    row("Jogos que já abriu", ma.activationRate, mb.activationRate, pct),
    row("Zerados com 100%", ma.perfectGames.length, mb.perfectGames.length, (n) => n.toLocaleString("pt-BR")),
    row("Na lista de desejos", ma.wishlistCount, mb.wishlistCount, (n) => n.toLocaleString("pt-BR")),
  ];
  if (ma.avgTicketCents != null && mb.avgTicketCents != null) {
    // Preço médio não tem "vencedor": é só retrato do bolso.
    rows.push({
      label: "Preço médio da wishlist",
      a: formatBRL(ma.avgTicketCents),
      b: formatBRL(mb.avgTicketCents),
      winner: null,
    });
  }

  const byId = new Map<PillarId, ComparePillar>();
  for (const [side, list] of [
    ["a", a.playedPillars],
    ["b", b.playedPillars],
  ] as const) {
    for (const p of list) {
      const cur = byId.get(p.id) ?? {
        id: p.id,
        name: p.name,
        color: p.color,
        a: 0,
        b: 0,
      };
      cur[side] = p.share;
      byId.set(p.id, cur);
    }
  }
  const pillars = [...byId.values()].filter((p) => p.a > 0 || p.b > 0).sort((x, y) => y.a + y.b - (x.a + x.b));
  // Afinidade = parte das horas que cai nos mesmos pilares (sobreposição das distribuições).
  const overlap = pillars.reduce((s, p) => s + Math.min(p.a, p.b), 0);
  const affinity = ma.totalMinutes > 0 && mb.totalMinutes > 0 ? Math.round(overlap * 100) : 0;

  const theirs = new Map<string, number>();
  for (const g of b.library) theirs.set(gameKey(g), g.minutes);
  const common: CommonGame[] = [];
  for (const g of a.library) {
    const other = theirs.get(gameKey(g));
    if (other != null) common.push({ name: g.name, appId: g.appId, a: g.minutes, b: other });
  }
  common.sort((x, y) => Math.min(y.a, y.b) - Math.min(x.a, x.b) || y.a + y.b - (x.a + x.b));

  const verdict =
    affinity >= 70
      ? "Almas gêmeas do controle"
      : affinity >= 45
        ? "Dupla que combina"
        : affinity >= 20
          ? "Gostos que se cruzam às vezes"
          : "Opostos completos";

  return {
    rows,
    pillars,
    common: common.slice(0, 12),
    commonCount: common.length,
    affinity,
    verdict,
  };
}

/** Texto pronto para mandar no WhatsApp junto com o link da comparação. */
export function compareShareText(a: Dossier, b: Dossier, c: Comparison): string {
  const games = c.commonCount ? `, ${plural(c.commonCount, "jogo", "jogos")} em comum` : "";
  return `${a.profile.personaName} x ${b.profile.personaName}: ${c.affinity}% de afinidade gamer (${c.verdict.toLowerCase()}${games}) 🎮 Veja:`;
}
