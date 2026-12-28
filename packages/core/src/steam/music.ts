// "Sua trilha sonora": músicas para ouvir jogando, escolhidas por regra (horas, gênero e tags).
// Puro, sem IA e sem chamada ao YouTube: a lista abaixo é fixa e o site só abre os links.
import type { AiSoundtrackId } from "./ai";
import type { Dossier, PillarId } from "./types";

export type MoodId = AiSoundtrackId;

/** Temas que nenhum pilar cobre, pelas tags da Steam (em inglês). */
const BY_TAG: [RegExp, MoodId][] = [
  [/\bwestern\b|cowboy|wild west/i, "faroeste"],
  [/cyberpunk/i, "neon"],
  [/\bspace\b|sci-fi|science fiction|space sim|aliens/i, "espacial"],
  [/\bcute\b|funny|cartoon|family friendly|comedy|colorful|cozy|wholesome/i, "animada"],
  [/horror|psychological horror|survival horror/i, "terror"],
  [/detective|thriller|\bnoir\b/i, "pesadelo"],
];

export const MOOD_BY_PILLAR: Record<PillarId, MoodId> = {
  survival: "acampamento",
  souls: "chefao",
  coop: "neon",
  narrative: "jornada",
  horror: "terror",
  puzzle: "lofi",
  indie: "pixel",
  roguelite: "pixel",
  sim: "lofi",
  tools: "lofi",
  other: "neon",
};

/** Clima de um jogo: tema pelas tags, senão o gênero. null = não dá para saber. */
export function moodOf(g: { tags: string[]; pillar: PillarId }): MoodId | null {
  // Só as 6 tags mais votadas: "Space" lá no fim da lista não faz o jogo ser espacial.
  const tags = g.tags.slice(0, 6).join(" | ");
  const theme = BY_TAG.find(([re]) => re.test(tags));
  if (theme) return theme[1];
  return g.pillar === "other" ? null : MOOD_BY_PILLAR[g.pillar];
}

export interface Song {
  artist: string;
  title: string;
  /** Id do vídeo no YouTube. */
  id: string;
}

export const SONGS: Record<MoodId, Song[]> = {
  acampamento: [
    { artist: "Wardruna", title: "Lyfjaberg", id: "VEizKmZlUAw" },
    { artist: "Heilung", title: "Krigsgaldr", id: "tpv261r01Eg" },
    { artist: "Wardruna", title: "Helvegen (ao vivo)", id: "n90SVmnomdM" },
  ],
  chefao: [
    { artist: "Verdi", title: "Dies Irae", id: "1LzBXe9--oM" },
    { artist: "Apocalyptica", title: "Path", id: "U_oaPY0Brrw" },
    { artist: "Mozart", title: "Lacrimosa", id: "SWv8OKXwVRM" },
  ],
  neon: [
    { artist: "Kavinsky", title: "Nightcall", id: "tLjHoNq_x0Q" },
    { artist: "The Midnight", title: "Sunset", id: "URma_gu1aNE" },
    { artist: "Perturbator", title: "Complete Domination", id: "fBfD1-aOiwI" },
  ],
  jornada: [
    { artist: "Two Steps From Hell", title: "Victory (ao vivo)", id: "H0VTurNn4Qw" },
    { artist: "Howard Shore", title: "Concerning Hobbits (ao vivo)", id: "f5cG_jwIENY" },
    { artist: "Loreena McKennitt", title: "The Mummers' Dance", id: "OkQGiOBVUSo" },
  ],
  pixel: [
    { artist: "Anamanaguchi", title: "Endless Fantasy", id: "6fdr-Fiv92c" },
    { artist: "Chipzel", title: "Spectra", id: "cQ8c7JICO-g" },
    { artist: "Disasterpeace", title: "Adventure", id: "BjETV85cjmE" },
  ],
  pesadelo: [
    { artist: "Massive Attack", title: "Angel", id: "e7DuXOxczp4" },
    { artist: "Portishead", title: "Roads (ao vivo)", id: "qj3QPx089g4" },
    { artist: "Trentemøller", title: "Moan", id: "zDZPxvO1ftY" },
  ],
  terror: [
    { artist: "John Carpenter", title: "Halloween Theme", id: "DkPVzs4DfQM" },
    { artist: "Saint-Saëns", title: "Danse Macabre", id: "WCmAIMgNon4" },
    { artist: "Goblin", title: "Suspiria", id: "esUBqxsiJ-s" },
  ],
  faroeste: [
    { artist: "Ennio Morricone", title: "The Good, the Bad and the Ugly (ao vivo)", id: "enuOArEfqGo" },
    { artist: "Johnny Cash", title: "(Ghost) Riders in the Sky", id: "rGRsATIVI8Y" },
    { artist: "Ennio Morricone", title: "The Ecstasy of Gold (ao vivo)", id: "gQg3A9WYsYE" },
  ],
  espacial: [
    { artist: "Hans Zimmer", title: "Cornfield Chase", id: "ek3ez7rS5BQ" },
    { artist: "Jean-Michel Jarre", title: "Oxygène, Pt. 4", id: "7f6s1rikg88" },
    { artist: "Carbon Based Lifeforms", title: "Interloper", id: "I8OjT-Q0HnA" },
  ],
  animada: [
    { artist: "OK Go", title: "Here It Goes Again", id: "dTAAsCNK7RA" },
    { artist: "Caravan Palace", title: "Jolie Coquine", id: "Ms77omnOfgU" },
    { artist: "Parov Stelar", title: "Booty Swing", id: "ga7hGR_74DQ" },
  ],
  lofi: [
    { artist: "Nujabes", title: "Aruarian Dance", id: "XnFOucmKlXA" },
    { artist: "Tycho", title: "Awake", id: "6XJBDX3Z0BY" },
    { artist: "Khruangbin", title: "White Gloves ii", id: "20cuFhgPLEo" },
  ],
};

export interface MusicPick {
  mood: MoodId;
  /** Jogo que representa o clima. */
  game: string;
  /** Jogado nas últimas 2 semanas. */
  recent: boolean;
  /** Horas somadas dos jogos desse clima. */
  minutes: number;
  games: number;
}

/** Menos de 1 hora é só teste: não diz do que a pessoa gosta. */
const MIN_MINUTES = 60;

/**
 * Até `max` climas diferentes. Manda quem tem mais horas; o jogo mais jogado nas últimas
 * 2 semanas garante uma vaga, para a trilha acompanhar o momento.
 */
export function pickMusic(d: Pick<Dossier, "library">, max = 3): MusicPick[] {
  const byMood = new Map<MoodId, { minutes: number; games: Dossier["library"] }>();
  let now: { mood: MoodId; game: Dossier["library"][number] } | null = null;
  for (const g of d.library) {
    if (g.minutes < MIN_MINUTES || g.pillar === "tools") continue;
    const mood = moodOf(g);
    if (!mood) continue;
    const m = byMood.get(mood) ?? { minutes: 0, games: [] };
    m.minutes += g.minutes;
    m.games.push(g);
    byMood.set(mood, m);
    if (g.minutesRecent >= MIN_MINUTES && g.minutesRecent > (now?.game.minutesRecent ?? 0)) now = { mood, game: g };
  }
  const ranked = [...byMood].sort((a, b) => b[1].minutes - a[1].minutes);
  let chosen = ranked.slice(0, max);
  if (now && !chosen.some(([mood]) => mood === now.mood)) {
    chosen = [...chosen.slice(0, max - 1), [now.mood, byMood.get(now.mood)!]];
  }
  return chosen.map(([mood, m]) => {
    const recent = now?.mood === mood;
    const game = recent ? now!.game : m.games.reduce((a, b) => (b.minutes > a.minutes ? b : a));
    return { mood, game: game.name, recent, minutes: m.minutes, games: m.games.length };
  });
}
