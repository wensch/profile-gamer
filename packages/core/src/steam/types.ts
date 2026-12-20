// Modelo de dados do dossiê. Compartilhado entre web (API + UI) e mobile.

export type DataSource = "steam" | "demo";

/** Situação de cada bloco de dados vindo da Steam. */
export type BlockStatus = "ok" | "private" | "no_api_key" | "error" | "empty";

export interface PlayerProfile {
  steamId: string;
  personaName: string;
  avatarUrl: string | null;
  profileUrl: string;
  vanity: string | null;
  countryCode: string | null;
  createdAt: number | null; // unix (s)
  memberSince: string | null; // texto livre vindo da Steam (ex.: "June 20, 2015")
  location: string | null;
}

/** Artes oficiais da loja (URLs completas). */
export interface GameArt {
  header: string | null; // 460x215
  capsule: string | null; // vertical 600x900 (biblioteca)
  hero: string | null; // banner largo 1920x620
}

export interface Achievements {
  unlocked: number;
  total: number;
}

export interface LibraryGame {
  appId: number | null;
  name: string;
  minutes: number;
  minutesRecent: number;
  lastPlayed: number | null; // unix (s)
  achievements: Achievements | null;
  tags: string[]; // nomes de tags da Steam (inglês), mais relevantes primeiro
  reviewPercent: number | null; // % de análises positivas
  reviewCount: number | null;
  headerImage: string | null;
  art: GameArt | null;
  /** Jogado pela Família Steam (biblioteca de outro membro): não está na conta, mas tem horas. */
  family?: boolean;
}

export interface WishlistItem {
  appId: number | null;
  name: string;
  priority: number; // 1 = topo da lista
  dateAdded: number | null; // unix (s)
  priceCents: number | null; // preço final em centavos de R$; null = sem preço
  originalPriceCents: number | null;
  discountPct: number;
  isFree: boolean;
  released: boolean;
  releaseLabel: string | null;
  tags: string[];
  reviewPercent: number | null;
  reviewCount: number | null;
  headerImage: string | null;
  art: GameArt | null;
}

/** Dados brutos normalizados, antes da análise. */
export interface RawProfileData {
  source: DataSource;
  fetchedAt: string; // ISO
  profile: PlayerProfile;
  library: LibraryGame[];
  wishlist: WishlistItem[];
  libraryStatus: BlockStatus;
  wishlistStatus: BlockStatus;
  warnings: string[];
  /** Algum dado ficou sem ler (ex.: conquistas que a Steam não respondeu a tempo). */
  partial?: boolean;
  /** Todos os jogos da Família Steam já jogados entraram (só na conta dona da chave da API). */
  familyComplete?: boolean;
}

export type PillarId =
  | "survival"
  | "souls"
  | "coop"
  | "narrative"
  | "horror"
  | "puzzle"
  | "indie"
  | "roguelite"
  | "sim"
  | "tools"
  | "other";

export interface PillarDef {
  id: PillarId;
  name: string;
  short: string;
  description: string;
  color: string;
}

export interface PlayedPillar {
  id: PillarId;
  name: string;
  color: string;
  minutes: number;
  share: number; // 0..1 das horas totais
  gameCount: number;
  games: { name: string; minutes: number; achievements: Achievements | null }[];
}

export type WishWeight = "Muito Alto" | "Alto" | "Médio-Alto" | "Médio" | "Traço Distintivo";

export interface WishedPillar {
  id: PillarId;
  name: string;
  color: string;
  count: number;
  share: number;
  weight: WishWeight;
  examples: { name: string; priority: number }[];
}

export interface PriceBand {
  id: "free" | "upTo50" | "50to150" | "aaa" | "unreleased";
  label: string;
  count: number;
  share: number;
}

export type InsightId = "immersion" | "triage" | "demos" | "golden" | "family";

export interface Insight {
  id: InsightId;
  title: string;
  tagline: string;
  summary: string;
  count: number;
  items: { name: string; detail: string }[];
}

export interface Metrics {
  totalGames: number;
  playedGames: number;
  backlogGames: number;
  activationRate: number; // 0..1
  totalMinutes: number;
  top7: { name: string; minutes: number }[];
  top7Minutes: number;
  top7Share: number; // 0..1
  perfectGames: { name: string; achievements: Achievements; minutes: number }[];
  perfectWeighty: number; // 100% com >= 10 conquistas
  gamesWithAchievements: number;
  wishlistCount: number;
  wishlistPriced: number;
  wishlistFree: number;
  wishlistUnreleased: number;
  avgTicketCents: number | null;
  medianTicketCents: number | null;
  wishlistTotalCents: number;
  topExpensive: { name: string; priceCents: number; priority: number }[];
}

export interface Archetype {
  title: string;
  primary: PillarId;
  soul: PillarId;
  description: string;
  traits: string[];
}

export interface Dossier {
  version: 1;
  source: DataSource;
  generatedAt: string;
  profile: PlayerProfile;
  libraryStatus: BlockStatus;
  wishlistStatus: BlockStatus;
  warnings: string[];
  partial?: boolean;
  familyComplete?: boolean;
  metrics: Metrics;
  archetype: Archetype;
  playedPillars: PlayedPillar[];
  wishedPillars: WishedPillar[];
  priceBands: PriceBand[];
  insights: Insight[];
  topWishlist: { name: string; priority: number; priceCents: number | null; released: boolean }[];
  synthesis: string;
  library: (LibraryGame & { pillar: PillarId })[];
  wishlist: (WishlistItem & { pillar: PillarId })[];
  /** Só na primeira carga da página: as listas vieram cortadas e estes são os totais reais. */
  listTotals?: { library: number; wishlist: number };
}
