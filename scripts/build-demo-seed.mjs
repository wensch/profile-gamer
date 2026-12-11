// Gera packages/core/src/steam/demo/exemplo.seed.ts a partir do texto do PDF de referência
// (um dossiê completo exportado em PDF, usado como base da persona fictícia PixelNômade).
//
// Uso:
//   pdftotext -layout dossie.pdf dossie.txt
//   node scripts/build-demo-seed.mjs dossie.txt
//
// Node puro, sem dependências (mesma regra dos outros scripts do template).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib.mjs";

const input = process.argv[2];
if (!input) {
  console.error("Uso: node scripts/build-demo-seed.mjs <dossie.txt>");
  process.exit(1);
}

const text = readFileSync(input, "utf8")
  .replace(/\f/g, "\n")
  .replace(/​/g, "")
  .replace(/ /g, " ");

const lines = text.split("\n").map((l) => l.trim());

const idx = (re) => lines.findIndex((l) => re.test(l));
const playedStart = idx(/^Jogos com Tempo Registrado/);
const backlogStart = idx(/^Backlog — 0 Horas/);
const wishStart = idx(/^Parte 3 — Anexo II/);

const num = (s) => Number(s.replace(/\./g, "").replace(",", "."));

// --- Jogados: "12. Nome: 58,1 horas | Conquistas: 29/29" ou "Nome: 22 min"
const played = [];
for (const l of lines.slice(playedStart + 1, backlogStart)) {
  const m = l.match(/^\d+\.\s*(.+?):\s*([\d.,]+)\s*(horas|min)(?:\s*\|\s*Conquistas:\s*(\d+)\/(\d+))?$/);
  if (!m) continue;
  const minutes = m[3] === "horas" ? Math.round(num(m[2]) * 60) : num(m[2]);
  played.push([m[1], minutes, m[4] ? Number(m[4]) : null, m[5] ? Number(m[5]) : null]);
}

// --- Backlog: "● Nome"
const backlog = [];
for (const l of lines.slice(backlogStart + 1, wishStart)) {
  const m = l.match(/^●\s*(.+)$/);
  if (m) backlog.push(m[1].trim());
}

// --- Wishlist: "● #12 - Nome (R$349,90)" — alguns nomes quebram linha.
const wishlist = [];
let pending = null;
const flush = (s) => {
  const m = s.match(/^#(\d+)\s*-\s*(.+)\s*\(([^()]*)\)$/);
  if (!m) return false;
  const label = m[3];
  let price = null; // centavos; null = sem preço / não lançado
  let free = false;
  if (/^R\$/.test(label)) price = Math.round(num(label.replace("R$", "")) * 100);
  else if (/Gratuito/i.test(label)) free = true;
  wishlist.push([Number(m[1]), m[2].trim(), price, free ? 1 : 0]);
  return true;
};
for (const l of lines.slice(wishStart + 1)) {
  const m = l.match(/^●\s*(#\d+.*)$/);
  if (m) {
    if (pending) flush(pending);
    pending = m[1];
    if (flush(pending)) pending = null;
  } else if (pending && l) {
    pending = `${pending} ${l}`;
    if (flush(pending)) pending = null;
  }
}

const out = `// GERADO por scripts/build-demo-seed.mjs a partir do dossiê de referência do perfil
// de exemplo (persona fictícia: PixelNômade). Não edite à mão.
//
// played:   [nome, minutos, conquistasObtidas | null, conquistasTotais | null]
// backlog:  nomes com 0 minutos
// wishlist: [prioridade, nome, preçoEmCentavos | null (sem preço / não lançado), gratuito (0|1)]

export const DEMO_PLAYED: [string, number, number | null, number | null][] = ${JSON.stringify(played)};

export const DEMO_BACKLOG: string[] = ${JSON.stringify(backlog)};

export const DEMO_WISHLIST: [number, string, number | null, 0 | 1][] = ${JSON.stringify(wishlist)};
`;

const target = resolve(root, "packages/core/src/steam/demo/exemplo.seed.ts");
writeFileSync(target, out);
console.log(
  `Seed gerado: ${played.length} jogados, ${backlog.length} backlog, ${wishlist.length} wishlist -> ${target}`,
);
