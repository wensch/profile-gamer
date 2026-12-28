// Leitura do dossiê por IA: monta um resumo compacto (o ai-gateway aceita até
// 8000 caracteres), pede JSON e valida a resposta. Puro TS, sem rede.
import { normalizeTitle } from "./pillars";
import { formatBRL, formatHours } from "./analyze";
import type { Dossier } from "./types";

export const AI_READING_VERSION = 2;

/** Trilhas que a IA pode escolher para o vídeo (os ids batem com as do app web). */
export const AI_SOUNDTRACKS = {
  acampamento: "tambores e flauta: sobrevivência, crafting, mundo aberto",
  chefao: "épico sombrio: soulslike, chefes difíceis",
  neon: "synthwave: ação, tiro, co-op, competitivo",
  jornada: "aventura orquestral: RPG, histórias",
  pixel: "chiptune 8-bit: indies, roguelites, retrô",
  pesadelo: "suspense e batimentos: tensão, mistério",
  terror: "caixinha de música macabra: horror",
  faroeste: "assobio e galope: velho oeste, cowboys",
  espacial: "sintetizadores flutuantes: espaço, ficção científica",
  animada: "xilofone saltitante: fofos, engraçados, casuais, festa",
  lofi: "batida tranquila: simulação, puzzles, aconchegantes",
} as const;
export type AiSoundtrackId = keyof typeof AI_SOUNDTRACKS;
export const AI_PROMPT_MAX_CHARS = 7800;

export interface AiRecommendation {
  name: string;
  reason: string;
  /** Preenchido pelo app: o jogo já está na wishlist do jogador. */
  inWishlist?: boolean;
  /** Preenchido pelo app (busca na loja): appid e capa horizontal. */
  appId?: number | null;
  image?: string | null;
}

export interface AiReading {
  version: typeof AI_READING_VERSION;
  /** Frase de impacto, boa para compartilhar. */
  headline: string;
  /** Tipo de gamer com nome criativo. */
  profileType: { name: string; description: string };
  strengths: string[];
  quirks: string[];
  /** Recomendações que não estão na biblioteca. */
  recommendations: AiRecommendation[];
  /** Escolhas da própria wishlist para jogar primeiro. */
  wishlistPicks: AiRecommendation[];
  /** Provocação bem-humorada (sem ofensa). */
  roast: string;
  /** Trilha do vídeo escolhida pela IA (leituras antigas não têm). */
  soundtrack?: { id: AiSoundtrackId; reason: string } | null;
}

export const AI_SYSTEM = [
  "Você é um analista de perfis gamer, divertido e perspicaz, que escreve em português do Brasil.",
  "Recebe o resumo de um perfil público da Steam e devolve uma leitura de personalidade gamer.",
  "Baseie-se só nos dados recebidos; não invente horas, conquistas nem jogos que a pessoa tenha.",
  "Use exatamente os números informados (não arredonde para cima nem exagere).",
  "Tom: leve, específico e elogioso, com humor sem ofensa. Nada de linguagem genérica.",
  "Responda APENAS com um objeto JSON válido, sem markdown e sem texto fora do JSON.",
].join(" ");

const SCHEMA_HINT = `Formato exato da resposta:
{"headline": "frase curta e marcante (máx. 120 caracteres)",
 "profileType": {"name": "nome criativo do tipo de gamer (2 a 5 palavras)", "description": "2 ou 3 frases"},
 "strengths": ["3 pontos fortes do jeito de jogar"],
 "quirks": ["3 manias ou padrões curiosos que os dados revelam"],
 "recommendations": [{"name": "nome oficial do jogo na Steam", "reason": "1 frase ligando ao perfil"}],
 "wishlistPicks": [{"name": "jogo da wishlist", "reason": "por que jogar primeiro"}],
 "roast": "1 ou 2 frases de provocação carinhosa",
 "soundtrack": {"id": "id de uma trilha abaixo", "reason": "1 frase curta: por que combina"}}
Trilhas (id: estilo): ${Object.entries(AI_SOUNDTRACKS).map(([id, d]) => `${id}: ${d}`).join("; ")}.
Escolha a trilha pelo clima dos jogos que a pessoa mais ama (temas como faroeste, espaço ou terror valem mais que o gênero).
Regras: 8 recomendações de jogos que NÃO aparecem nas listas abaixo (biblioteca e wishlist); 3 escolhas em wishlistPicks, tiradas da wishlist listada.`;

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

function joinUntil(items: string[], max: number) {
  let out = "";
  for (const it of items) {
    const next = out ? `${out}; ${it}` : it;
    if (next.length > max) break;
    out = next;
  }
  return out;
}

/** Resumo do dossiê para a IA, sempre dentro de AI_PROMPT_MAX_CHARS. */
export function buildAiPrompt(d: Dossier): string {
  const m = d.metrics;
  const played = [...d.library].filter((g) => g.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  const lines: string[] = [];

  // Sem apelido nem SteamID: a página de privacidade promete que eles não vão para a IA.
  if (d.profile.memberSince) lines.push(`Na Steam desde ${d.profile.memberSince}`);
  lines.push(`Arquétipo calculado: ${d.archetype.title}. Traços: ${d.archetype.traits.join("; ")}`);

  if (d.library.length) {
    lines.push(
      `Biblioteca: ${m.totalGames} jogos, ${m.playedGames} jogados (${pct(m.activationRate)}), ${m.backlogGames} nunca jogados (backlog), ${formatHours(m.totalMinutes)} no total.`,
      `Top 7 concentra ${pct(m.top7Share)} das horas: ${m.top7.map((g) => `${g.name} ${formatHours(g.minutes)}`).join("; ")}`,
      `100% de conquistas: ${m.perfectGames.length} jogos (${m.perfectWeighty} com 10+ conquistas)${m.perfectGames.length ? `: ${joinUntil(m.perfectGames.map((g) => g.name), 300)}` : ""}`,
      `Horas por pilar: ${d.playedPillars
        .filter((p) => p.minutes > 0)
        .map((p) => `${p.name} ${pct(p.share)}`)
        .join("; ")}`,
    );
  } else {
    lines.push("Biblioteca: indisponível (privada ou sem chave).");
  }

  if (d.wishlist.length) {
    lines.push(
      `Wishlist: ${m.wishlistCount} jogos; ticket médio ${m.avgTicketCents != null ? formatBRL(m.avgTicketCents) : "n/d"}; ${m.wishlistUnreleased} não lançados.`,
      `Pilares desejados: ${d.wishedPillars.map((p) => `${p.name} ${pct(p.share)} (${p.weight})`).join("; ")}`,
      `Faixas de preço: ${d.priceBands.map((b) => `${b.label} ${b.count}`).join("; ")}`,
    );
  }

  for (const ins of d.insights) {
    if (ins.count) lines.push(`Padrão "${ins.title}": ${ins.count} — ${ins.summary}`);
  }

  // Listas para a IA saber o que a pessoa já tem (e não recomendar de novo).
  const base = lines.join("\n");
  const budget = AI_PROMPT_MAX_CHARS - base.length - SCHEMA_HINT.length - 200;
  const playedNames = joinUntil(
    played.slice(0, 120).map((g) => g.name),
    Math.max(400, Math.floor(budget * 0.55)),
  );
  const wishNames = joinUntil(
    [...d.wishlist].sort((a, b) => a.priority - b.priority).map((g) => g.name),
    Math.max(300, Math.floor(budget * 0.45)),
  );

  const prompt = [
    base,
    playedNames && `Biblioteca (mais jogados primeiro): ${playedNames}`,
    wishNames && `Wishlist (prioridade primeiro): ${wishNames}`,
    "",
    SCHEMA_HINT,
  ]
    .filter((s) => s !== "")
    .join("\n");

  return prompt.length > AI_PROMPT_MAX_CHARS ? prompt.slice(0, AI_PROMPT_MAX_CHARS) : prompt;
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function strList(v: unknown, max: number, len = 200): string[] {
  return Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : [];
}

function recList(v: unknown, max: number): AiRecommendation[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => ({ name: str(x?.name, 120), reason: str(x?.reason, 240) }))
    .filter((r) => r.name)
    .slice(0, max);
}

function parseSoundtrack(v: any): AiReading["soundtrack"] {
  const id = str(v?.id, 20).toLowerCase();
  return id in AI_SOUNDTRACKS ? { id: id as AiSoundtrackId, reason: str(v?.reason, 160) } : null;
}

/** Lê o JSON da IA (tolerante a cercas de markdown) e aplica as regras do app. */
export function parseAiReading(text: string, d: Dossier): AiReading {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("A IA não devolveu JSON");
  const raw = JSON.parse(text.slice(start, end + 1)) as Record<string, any>;

  const owned = new Set(d.library.map((g) => normalizeTitle(g.name)));
  const wished = new Set(d.wishlist.map((g) => normalizeTitle(g.name)));

  const recommendations = recList(raw.recommendations, 8)
    .filter((r) => !owned.has(normalizeTitle(r.name)))
    .map((r) => ({ ...r, inWishlist: wished.has(normalizeTitle(r.name)) }))
    .slice(0, 5);
  const wishlistPicks = recList(raw.wishlistPicks, 5)
    .filter((r) => wished.has(normalizeTitle(r.name)))
    .slice(0, 3);

  const reading: AiReading = {
    version: AI_READING_VERSION,
    headline: str(raw.headline, 160),
    profileType: {
      name: str(raw.profileType?.name, 60),
      description: str(raw.profileType?.description, 500),
    },
    strengths: strList(raw.strengths, 4),
    quirks: strList(raw.quirks, 4),
    recommendations,
    wishlistPicks,
    roast: str(raw.roast, 300),
    soundtrack: parseSoundtrack(raw.soundtrack),
  };
  if (!reading.headline || !reading.profileType.name) throw new Error("Resposta da IA incompleta");
  return reading;
}

/** Hash curto (FNV-1a) do prompt: muda quando o perfil muda o suficiente. */
export function aiInputHash(prompt: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < prompt.length; i++) {
    h ^= prompt.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

