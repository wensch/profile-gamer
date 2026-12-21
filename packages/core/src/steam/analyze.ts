// Motor de análise: transforma biblioteca + wishlist normalizadas no dossiê.
// Puro (sem I/O), roda igual no servidor, no navegador e no mobile.
import { classifyGame, normalizeTitle, PILLARS, PILLAR_ORDER } from "./pillars";
import type {
  Archetype,
  Dossier,
  Insight,
  LibraryGame,
  Metrics,
  PillarId,
  PlayedPillar,
  PriceBand,
  RawProfileData,
  WishedPillar,
  WishlistItem,
  WishWeight,
} from "./types";

export const IMMERSION_MINUTES = 100 * 60;
export const TRIAGE_MAX_MINUTES = 30;
export const FAMILY_MAX_MINUTES = 60;
export const GOLDEN_MIN_REVIEW = 90;
export const WEIGHTY_ACHIEVEMENTS = 10;

const DEMO_RE = /(\bdemo\b|\bprologue\b|pr[oó]logo|vers[aã]o de teste|\bplaytest\b|\btrial\b)/i;

// Clássicos aclamados: usados no "Backlog de Ouro" quando não há nota da Steam.
const ACCLAIMED = [
  "sekiro", "death stranding", "mass effect legendary edition", "bioshock", "bioshock infinite",
  "bioshock 2", "dishonored", "dishonored 2", "batman arkham asylum", "batman arkham city",
  "batman arkham knight", "resident evil 2", "resident evil 4", "resident evil 7", "resident evil village",
  "the witcher 3", "half life 2", "portal 2", "hollow knight", "celeste", "hades", "outer wilds",
  "disco elysium", "inside", "limbo", "journey", "red dead redemption 2", "the elder scrolls v",
  "fallout new vegas", "metro exodus", "doom eternal", "baldur s gate 3", "elden ring", "god of war",
  "kingdom come deliverance", "darkwood", "cult of the lamb", "dead cells", "the binding of isaac",
  "deep rock galactic", "left 4 dead 2", "black mesa", "chrono trigger", "final fantasy vii",
  "metal gear solid 3", "middle earth shadow of mordor", "hellblade", "gris", "abzu", "slay the spire",
  "stray", "lies of p", "hyper light drifter", "fez", "papers please", "what remains of edith finch",
  "it takes two", "a plague tale", "alan wake", "control", "the last of us", "ori and the",
  "frostpunk", "kerbal space program", "terraria", "stardew valley", "balatro", "into the breach",
  "crypt of the necrodancer", "metal slug 3", "max payne 2", "mortal kombat 11", "life is strange",
  "heavy rain", "halo the master chief collection", "assassin s creed ii", "assassin s creed iv",
];
const ACCLAIMED_KEYS = ACCLAIMED.map(normalizeTitle);

function isAcclaimed(g: LibraryGame): boolean {
  const n = normalizeTitle(g.name);
  const inList = ACCLAIMED_KEYS.some((k) => n === k || n.startsWith(k + " "));
  if (g.reviewPercent == null) return inList;
  // Com nota da Steam: excepcional (95%+) ou clássico consagrado bem avaliado.
  const popular = (g.reviewCount ?? 0) >= 10_000;
  return (popular && g.reviewPercent >= GOLDEN_MIN_REVIEW) || (inList && g.reviewPercent >= 80);
}

/** "1 jogo" / "3 jogos" (no lugar de "jogo(s)"). */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatHours(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = minutes / 60;
  return `${h >= 100 ? Math.round(h).toLocaleString("pt-BR") : h.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}h`;
}

export function formatBRL(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function priceBandOf(w: Pick<WishlistItem, "isFree" | "priceCents" | "released">): PriceBand["id"] {
  if (w.isFree) return "free";
  if (w.priceCents == null) return "unreleased";
  if (w.priceCents <= 5000) return "upTo50";
  if (w.priceCents <= 15000) return "50to150";
  return "aaa";
}

const PRICE_BAND_LABEL: Record<PriceBand["id"], string> = {
  free: "Gratuito",
  upTo50: "Até R$ 50",
  "50to150": "R$ 50–150",
  aaa: "AAA > R$ 150",
  unreleased: "Não lançado / sem preço",
};

/** Nome-base de uma demo: "Holstin Demo" -> "holstin". */
export function demoBaseName(name: string): string {
  return normalizeTitle(
    name
      .replace(/\s*[-–:]\s*(demo do pr[oó]logo|prologue demo|demo|prologue|playtest|pr[oó]logo)\b.*$/i, "")
      .replace(/\b(demo|prologue|playtest|pr[oó]logo)\b/gi, ""),
  );
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

/** Peso relativo entre os pilares classificados (ignora "Outros"). */
function weightFor(share: number, rank: number): WishWeight {
  if (rank <= 2 || share >= 0.2) return "Muito Alto";
  if (rank <= 4 || share >= 0.12) return "Alto";
  if (rank <= 5 || share >= 0.08) return "Médio-Alto";
  if (rank <= 7) return "Médio";
  return "Traço Distintivo";
}

// --- Arquétipo ----------------------------------------------------------------

const NOUN: Record<PillarId, string> = {
  survival: "Sobrevivente",
  souls: "Duelista",
  coop: "Operador",
  narrative: "Cronista",
  horror: "Caçador de Pesadelos",
  puzzle: "Detetive",
  indie: "Curador Indie",
  roguelite: "Viciado em Runs",
  sim: "Engenheiro",
  tools: "Criador",
  other: "Explorador",
};

const ADJECTIVE: Record<PillarId, string> = {
  survival: "Estrategista",
  souls: "Implacável",
  coop: "Tático",
  narrative: "Imersivo",
  horror: "Destemido",
  puzzle: "Analítico",
  indie: "Sensível",
  roguelite: "Incansável",
  sim: "Metódico",
  tools: "Criativo",
  other: "Eclético",
};

const SOUL_DESC: Record<PillarId, string> = {
  survival: "mundos sistêmicos de construção e sobrevivência",
  souls: "combate técnico e desafios de alta exigência",
  coop: "tensão cooperativa e partidas em equipe",
  narrative: "histórias densas e RPGs de alto impacto",
  horror: "terror psicológico e horror clássico",
  puzzle: "mistérios investigativos e puzzles crípticos (\"jogos de caderninho\")",
  indie: "obras independentes com forte identidade visual",
  roguelite: "runs curtas e builds criativas",
  sim: "simulação, corrida e jogos aconchegantes",
  tools: "ferramentas criativas",
  other: "um pouco de tudo",
};

function buildArchetype(
  metrics: Metrics,
  played: PlayedPillar[],
  wished: WishedPillar[],
  insights: Insight[],
  name: string,
): Archetype {
  const real = (id: PillarId) => id !== "other" && id !== "tools";
  const primary = played.find((p) => real(p.id))?.id ?? wished.find((p) => real(p.id))?.id ?? "other";
  // "Alma" = o que deseja muito além do que já joga (maior saldo wishlist% - horas%).
  const wishedTotal = wished.filter((p) => real(p.id)).reduce((s, p) => s + p.count, 0);
  const playedTotal = played.filter((p) => real(p.id)).reduce((s, p) => s + p.minutes, 0);
  const gap = (id: PillarId) =>
    (wishedTotal ? (wished.find((p) => p.id === id)?.count ?? 0) / wishedTotal : 0) -
    (playedTotal ? (played.find((p) => p.id === id)?.minutes ?? 0) / playedTotal : 0);
  const candidates = [...new Set([...wished, ...played].map((p) => p.id))].filter((id) => real(id) && id !== primary);
  const soul = candidates.sort((a, b) => gap(b) - gap(a))[0] ?? primary;

  const title = `${NOUN[primary]} ${ADJECTIVE[primary]} com Alma de ${NOUN[soul]}`;

  const traits: string[] = [];
  if (metrics.top7Share >= 0.5) traits.push("Fiel a poucos títulos");
  else if (metrics.playedGames > 0) traits.push("Explorador de catálogo");
  if (metrics.perfectWeighty >= 2) traits.push("Platinador Seletivo");
  const count = (id: Insight["id"]) => insights.find((i) => i.id === id)?.count ?? 0;
  if (count("immersion") >= 3) traits.push("Imersão Total");
  if (count("triage") >= 15) traits.push("Triagem Rápida");
  if (count("demos") >= 5) traits.push("Caçador de Demos");
  if (count("golden") >= 5) traits.push("Imune ao Hype");
  if (metrics.wishlistCount && metrics.wishlistUnreleased / metrics.wishlistCount >= 0.15)
    traits.push("Radar de Lançamentos");
  if (metrics.activationRate < 0.35 && metrics.totalGames >= 50) traits.push("Backlog Gigante");

  const primaryPillar = played.find((p) => p.id === primary);
  const description =
    `${name} prospera em ${SOUL_DESC[primary]}` +
    (primaryPillar ? ` (${formatHours(primaryPillar.minutes)} no pilar principal)` : "") +
    `, mas equilibra essa intensidade com ${SOUL_DESC[soul]}.` +
    (metrics.top7Share >= 0.5
      ? ` Os 7 jogos mais jogados concentram ${Math.round(metrics.top7Share * 100)}% de todas as horas: quando um jogo "clica", ele recebe centenas de horas.`
      : ` As horas estão bem distribuídas: um perfil que gosta de experimentar.`);

  return { title, primary, soul, description, traits };
}

// --- Análise principal --------------------------------------------------------

export function analyzeProfile(raw: RawProfileData): Dossier {
  const library = raw.library.map((g) => ({ ...g, pillar: classifyGame(g.name, g.tags) }));
  const wishlist = [...raw.wishlist]
    .sort((a, b) => a.priority - b.priority)
    .map((w) => ({ ...w, pillar: classifyGame(w.name, w.tags) }));

  const playedList = library.filter((g) => g.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  const totalMinutes = playedList.reduce((s, g) => s + g.minutes, 0);
  const top7 = playedList.slice(0, 7).map((g) => ({ name: g.name, minutes: g.minutes }));
  const top7Minutes = top7.reduce((s, g) => s + g.minutes, 0);

  const withAch = library.filter((g) => g.achievements && g.achievements.total > 0);
  const perfect = withAch
    .filter((g) => g.achievements!.unlocked === g.achievements!.total)
    .sort((a, b) => b.achievements!.total - a.achievements!.total || b.minutes - a.minutes)
    .map((g) => ({ name: g.name, achievements: g.achievements!, minutes: g.minutes }));

  const priced = wishlist.filter((w) => !w.isFree && w.priceCents != null);
  const prices = priced.map((w) => w.priceCents!);
  const wishlistTotalCents = prices.reduce((s, p) => s + p, 0);

  const metrics: Metrics = {
    totalGames: library.length,
    playedGames: playedList.length,
    backlogGames: library.length - playedList.length,
    activationRate: library.length ? playedList.length / library.length : 0,
    totalMinutes,
    top7,
    top7Minutes,
    top7Share: totalMinutes ? top7Minutes / totalMinutes : 0,
    perfectGames: perfect,
    perfectWeighty: perfect.filter((p) => p.achievements.total >= WEIGHTY_ACHIEVEMENTS).length,
    gamesWithAchievements: withAch.length,
    wishlistCount: wishlist.length,
    wishlistPriced: priced.length,
    wishlistFree: wishlist.filter((w) => w.isFree).length,
    wishlistUnreleased: wishlist.filter((w) => !w.isFree && w.priceCents == null).length,
    avgTicketCents: prices.length ? Math.round(wishlistTotalCents / prices.length) : null,
    medianTicketCents: median(prices),
    wishlistTotalCents,
    topExpensive: [...priced]
      .sort((a, b) => b.priceCents! - a.priceCents!)
      .slice(0, 6)
      .map((w) => ({ name: w.name, priceCents: w.priceCents!, priority: w.priority })),
  };

  // Pilares jogados (por horas)
  const playedPillars: PlayedPillar[] = PILLAR_ORDER.map((id) => {
    const games = playedList.filter((g) => g.pillar === id);
    const minutes = games.reduce((s, g) => s + g.minutes, 0);
    return {
      id,
      name: PILLARS[id].name,
      color: PILLARS[id].color,
      minutes,
      share: totalMinutes ? minutes / totalMinutes : 0,
      gameCount: games.length,
      games: games.slice(0, 8).map((g) => ({ name: g.name, minutes: g.minutes, achievements: g.achievements })),
    };
  })
    .filter((p) => p.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  // Pilares desejados (por contagem, desempate pela "temperatura" da prioridade)
  const wishedRaw = PILLAR_ORDER.map((id) => {
    const items = wishlist.filter((w) => w.pillar === id);
    const heat = items.reduce((s, w) => s + 1 / Math.sqrt(w.priority), 0);
    return { id, items, heat };
  }).filter((p) => p.items.length > 0);
  const classified = wishedRaw.filter((p) => p.id !== "other");
  classified.sort((a, b) => b.items.length + b.heat * 2 - (a.items.length + a.heat * 2));
  const classifiedTotal = classified.reduce((s, p) => s + p.items.length, 0);
  const wishedPillars: WishedPillar[] = [...classified, ...wishedRaw.filter((p) => p.id === "other")].map(
    (p, i) => {
      const share = wishlist.length ? p.items.length / wishlist.length : 0;
      const relShare = classifiedTotal ? p.items.length / classifiedTotal : 0;
      return {
        id: p.id,
        name: PILLARS[p.id].name,
        color: PILLARS[p.id].color,
        count: p.items.length,
        share,
        weight: p.id === "other" ? "Traço Distintivo" : weightFor(relShare, i + 1),
        examples: p.items.slice(0, 10).map((w) => ({ name: w.name, priority: w.priority })),
      };
    },
  );

  // Faixas de preço
  const bandCount = new Map<PriceBand["id"], number>();
  for (const w of wishlist) bandCount.set(priceBandOf(w), (bandCount.get(priceBandOf(w)) ?? 0) + 1);
  const priceBands: PriceBand[] = (["free", "upTo50", "50to150", "aaa", "unreleased"] as const).map((id) => ({
    id,
    label: PRICE_BAND_LABEL[id],
    count: bandCount.get(id) ?? 0,
    share: wishlist.length ? (bandCount.get(id) ?? 0) / wishlist.length : 0,
  }));

  // Insights "8 ou 80"
  const wishByName = new Map(wishlist.map((w) => [normalizeTitle(w.name), w]));
  const findInWishlist = (name: string) => {
    const n = normalizeTitle(name);
    if (!n) return undefined;
    const exact = wishByName.get(n);
    if (exact) return exact;
    return wishlist.find((w) => {
      const wn = normalizeTitle(w.name);
      return wn.startsWith(n + " ") || n.startsWith(wn + " ");
    });
  };

  const immersion = playedList.filter((g) => g.minutes >= IMMERSION_MINUTES);
  const triage = playedList.filter((g) => g.minutes >= 1 && g.minutes <= TRIAGE_MAX_MINUTES && !DEMO_RE.test(g.name));
  const demos = library.filter((g) => DEMO_RE.test(g.name));
  const demoMatches = demos
    .map((d) => ({ demo: d, full: findInWishlist(demoBaseName(d.name)) }))
    .sort((a, b) => Number(!!b.full) - Number(!!a.full));
  const golden = library
    .filter((g) => g.minutes === 0 && !DEMO_RE.test(g.name) && isAcclaimed(g))
    .sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || (b.reviewPercent ?? 0) - (a.reviewPercent ?? 0));
  const family = playedList
    .filter((g) => g.minutes <= FAMILY_MAX_MINUTES && !DEMO_RE.test(g.name))
    .map((g) => ({ g, w: findInWishlist(g.name) }))
    .filter((x) => x.w && normalizeTitle(x.w.name) === normalizeTitle(x.g.name));

  const insights: Insight[] = [
    {
      id: "immersion",
      title: "Imersão Total",
      tagline: "Jogos acima de 100 horas",
      summary: immersion.length
        ? `${plural(immersion.length, "jogo passou", "jogos passaram")} das 100 horas, somando ${formatHours(
            immersion.reduce((s, g) => s + g.minutes, 0),
          )}. Quando um jogo clica, ele vira moradia.`
        : "Nenhum jogo passou das 100 horas ainda.",
      count: immersion.length,
      items: immersion.map((g) => ({
        name: g.name,
        detail: formatHours(g.minutes) + (g.achievements ? ` · ${g.achievements.unlocked}/${g.achievements.total} conquistas` : ""),
      })),
    },
    {
      id: "triage",
      title: "Triagem Rápida",
      tagline: "Testados por 1 a 30 minutos",
      summary: `${plural(triage.length, "jogo recebeu", "jogos receberam")} no máximo 30 minutos: teste de mecânica e desempenho antes de decidir se vale a imersão.`,
      count: triage.length,
      items: triage.map((g) => ({ name: g.name, detail: formatHours(g.minutes) })),
    },
    {
      id: "demos",
      title: "Caçador de Demos",
      tagline: "Demos e prólogos na biblioteca",
      summary: `${plural(demos.length, "demo ou prólogo", "demos e prólogos")} na biblioteca; ${
        demoMatches.filter((d) => d.full).length
      } delas já têm o jogo completo na wishlist. A demo funciona como filtro antes da compra.`,
      count: demos.length,
      items: demoMatches.map(({ demo, full }) => ({
        name: demo.name,
        detail: full ? `Completo na wishlist (#${full.priority})` : demo.minutes ? formatHours(demo.minutes) : "Não aberta",
      })),
    },
    {
      id: "golden",
      title: "Backlog de Ouro",
      tagline: "Clássicos aclamados parados em 0h",
      summary: golden.length
        ? `${plural(golden.length, "título muito bem avaliado nunca foi aberto", "títulos muito bem avaliados nunca foram abertos")}. Não joga por pressão social: se não conversa com o perfil, fica para depois.`
        : "Nenhum clássico aclamado esquecido no backlog.",
      count: golden.length,
      items: golden.map((g) => ({
        name: g.name,
        detail: g.reviewPercent != null ? `${g.reviewPercent}% positivas` : "Aclamado pela crítica",
      })),
    },
    {
      id: "family",
      title: "Rastro de Compartilhamento",
      tagline: "Poucos minutos + ainda na wishlist",
      summary: family.length
        ? `${plural(family.length, "jogo tem", "jogos têm")} poucos minutos registrados e continuam na wishlist: sinal típico de Steam Family ou fim de semana gratuito.`
        : "Nenhum indício de jogos testados via compartilhamento familiar.",
      count: family.length,
      items: family.map(({ g, w }) => ({ name: g.name, detail: `${formatHours(g.minutes)} · wishlist #${w!.priority}` })),
    },
  ];

  const archetype = buildArchetype(metrics, playedPillars, wishedPillars, insights, raw.profile.personaName);

  const synthesis =
    `${raw.profile.personaName} é um ${archetype.title}: ${archetype.description}` +
    (metrics.perfectWeighty
      ? ` Fecha 100% das conquistas quando se apaixona (${perfect
          .filter((p) => p.achievements.total >= WEIGHTY_ACHIEVEMENTS)
          .slice(0, 4)
          .map((p) => `${p.name} ${p.achievements.unlocked}/${p.achievements.total}`)
          .join(", ")}).`
      : "");

  return {
    version: 1,
    source: raw.source,
    generatedAt: raw.fetchedAt,
    profile: raw.profile,
    libraryStatus: raw.libraryStatus,
    wishlistStatus: raw.wishlistStatus,
    warnings: raw.warnings,
    ...(raw.partial ? { partial: true } : {}),
    ...(raw.familyComplete ? { familyComplete: true } : {}),
    metrics,
    archetype,
    playedPillars,
    wishedPillars,
    priceBands,
    insights,
    topWishlist: wishlist.slice(0, 10).map((w) => ({
      name: w.name,
      priority: w.priority,
      priceCents: w.priceCents,
      released: w.released,
    })),
    synthesis,
    library,
    wishlist,
  };
}
