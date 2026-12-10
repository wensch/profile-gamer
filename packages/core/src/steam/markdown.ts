// Exporta o dossiê no mesmo formato do documento de referência.
import { formatBRL, formatHours, priceBandOf } from "./analyze";
import type { Dossier } from "./types";

const pct = (v: number) => `${Math.round(v * 100)}%`;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function hoursLine(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.round((minutes / 60) * 10) / 10;
  return `${h.toLocaleString("pt-BR")} horas`;
}

export function dossierToMarkdown(d: Dossier): string {
  const { profile: p, metrics: m, archetype: a } = d;
  const out: string[] = [];
  const push = (...l: string[]) => out.push(...l);

  push(
    `# Dossiê Gamer Completo — ${p.personaName} (Steam)`,
    "",
    `**Perfil Steam:** ${p.profileUrl}  `,
    `**SteamID64:** ${p.steamId}  `,
    `**Data de consolidação:** ${formatDate(d.generatedAt)}`,
    "",
    "## Parte 1 — Análise do Perfil Gamer",
    "",
    "### 1. Raio-X Numérico da Conta",
    "",
    "| Métrica | Dado da Conta | Leitura do Comportamento |",
    "|---|---|---|",
    `| Biblioteca Total | ${m.totalGames} jogos (${m.playedGames} jogados / ${m.backlogGames} em backlog) | Taxa de ativação de ~${pct(m.activationRate)} |`,
    `| Concentração de Horas | Top 7 jogos somam ~${Math.round(m.top7Minutes / 60).toLocaleString("pt-BR")} horas (${pct(m.top7Share)}) | ${m.top7Share >= 0.5 ? "Fidelidade extrema aos jogos que \"clicam\"" : "Horas bem distribuídas entre vários títulos"} |`,
    `| Platinador Seletivo | ${m.perfectGames.length} jogos 100% (${m.perfectWeighty} com ${10}+ conquistas) | ${m.perfectGames.slice(0, 5).map((g) => `${g.name} ${g.achievements.unlocked}/${g.achievements.total}`).join(", ") || "—"} |`,
    `| Lista de Desejos | ${m.wishlistCount} títulos | Ticket médio ${formatBRL(m.avgTicketCents)} · ${m.wishlistUnreleased} sem preço / não lançados |`,
    "",
    `### 2. Arquétipo Gamer: "${a.title}"`,
    "",
    a.description,
    "",
    a.traits.length ? `**Traços:** ${a.traits.join(" · ")}` : "",
    "",
    "### 3. O Que Mais Tem Jogado (Pilares Reais da Biblioteca)",
    "",
  );
  d.playedPillars
    .filter((pl) => pl.id !== "other")
    .slice(0, 6)
    .forEach((pl, i) => {
      push(
        `${i + 1}. **${pl.name}** — ${formatHours(pl.minutes)} (${pct(pl.share)} das horas)  `,
        `   ${pl.games
          .slice(0, 6)
          .map(
            (g) =>
              `${g.name} (${formatHours(g.minutes)}${g.achievements ? ` — ${g.achievements.unlocked}/${g.achievements.total} conquistas` : ""})`,
          )
          .join(", ")}.`,
      );
    });

  push(
    "",
    `### 4. O Que Mais Tem Desejado (Padrões da Wishlist de ${m.wishlistCount} Jogos)`,
    "",
    "| Pilar de Estilo na Wishlist | Peso no Perfil | Exemplos Marcantes na Lista |",
    "|---|---|---|",
    ...d.wishedPillars
      .filter((w) => w.id !== "other")
      .map((w) => `| ${w.name} | ${w.weight} | ${w.examples.map((e) => `${e.name} (#${e.priority})`).join(", ")} |`),
    "",
    "**Características de Consumo da Lista de Desejos**",
    "",
    `- **Top 10 Imediato (Radar Mais Quente):** ${d.topWishlist.map((t) => `${t.name} (#${t.priority})`).join(", ")}.`,
    `- **Wishlist como Radar de Lançamentos:** ${m.wishlistUnreleased} itens (${pct(
      m.wishlistCount ? m.wishlistUnreleased / m.wishlistCount : 0,
    )}) estão sem preço / não lançados.`,
    `- **Faixa de Preço:** ${d.priceBands.map((b) => `${b.label}: ${b.count}`).join(" · ")}. Ticket médio ${formatBRL(
      m.avgTicketCents,
    )}, mediana ${formatBRL(m.medianTicketCents)}. Mais caros: ${m.topExpensive
      .map((t) => `${t.name} a ${formatBRL(t.priceCents)}`)
      .join(", ")}.`,
    "",
    '### 5. Cruzamento Comportamental: O Padrão "8 ou 80"',
    "",
    ...d.insights.map(
      (ins, i) =>
        `${i + 1}. **${ins.title}:** ${ins.summary}${
          ins.items.length ? ` Ex.: ${ins.items.slice(0, 6).map((x) => x.name).join(", ")}.` : ""
        }`,
    ),
    "",
    "### 6. Síntese Final",
    "",
    d.synthesis,
    "",
    `## Parte 2 — Anexo I: Biblioteca Steam Completa (${m.totalGames} Jogos)`,
    "",
    `**Resumo:** ${m.totalGames} jogos | ${m.playedGames} jogados | ${m.backlogGames} nunca jogados`,
    "",
    `### Jogos com Tempo Registrado (${m.playedGames} títulos)`,
    "",
  );
  const played = d.library.filter((g) => g.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  played.forEach((g, i) =>
    push(
      `${i + 1}. ${g.name}: ${hoursLine(g.minutes)}${
        g.achievements && g.achievements.total ? ` | Conquistas: ${g.achievements.unlocked}/${g.achievements.total}` : ""
      }`,
    ),
  );
  push("", `### Backlog — 0 Horas Registradas (${m.backlogGames} títulos)`, "");
  d.library
    .filter((g) => g.minutes === 0)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
    .forEach((g) => push(`- ${g.name}`));

  push("", `## Parte 3 — Anexo II: Lista de Desejos Steam Completa (${m.wishlistCount} Jogos)`, "");
  d.wishlist.forEach((w) => {
    const band = priceBandOf(w);
    const price = band === "free" ? "Gratuito" : band === "unreleased" ? "Sem preço / Não lançado" : formatBRL(w.priceCents);
    push(`- #${w.priority} - ${w.name} (${price})`);
  });

  push("", "---", `_Gerado por Profile Gamer · fonte: ${d.source === "demo" ? "demonstração" : "Steam Web API"}_`, "");
  return out.join("\n");
}

/** Versão .txt: Markdown sem marcações. */
export function dossierToText(d: Dossier): string {
  return dossierToMarkdown(d)
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/ {2}$/gm, "")
    .replace(/^\|---.*$/gm, "")
    .replace(/^\| (.*) \|$/gm, (_, row: string) => row.split(" | ").join("  —  "));
}
