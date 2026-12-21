// Pilares de gênero: agrupam jogos por afinidade mecânica e temática.
// A classificação usa, nesta ordem:
//   1. um catálogo curado de títulos conhecidos;
//   2. as tags da Steam (nomes em inglês, as primeiras pesam mais);
//   3. "other" quando nada bate.
import type { PillarDef, PillarId } from "./types";

export const PILLARS: Record<PillarId, PillarDef> = {
  survival: {
    id: "survival",
    name: "Sobrevivência, Crafting & Sandbox",
    short: "Sobrevivência",
    description: "Construir bases, gerenciar recursos e sobreviver a mundos hostis, quase sempre em grupo.",
    color: "#22c55e",
  },
  souls: {
    id: "souls",
    name: "Soulslike, Metroidvania & Ação Técnica",
    short: "Soulslike",
    description: "Combate punitivo, exploração sem guia e domínio mecânico conquistado na repetição.",
    color: "#ef4444",
  },
  coop: {
    id: "coop",
    name: "Extração, Co-op & Tático",
    short: "Co-op/Tático",
    description: "Tensão em equipe, extração, PvE com PvP (jogadores contra jogadores) e partidas competitivas.",
    color: "#f97316",
  },
  narrative: {
    id: "narrative",
    name: "Narrativa Imersiva & RPGs de Alto Impacto",
    short: "Narrativa/RPG",
    description: "Histórias densas, mundos abertos cinematográficos e direção de arte marcante.",
    color: "#a855f7",
  },
  horror: {
    id: "horror",
    name: "Terror Psicológico & Survival Horror",
    short: "Terror",
    description: "Atmosfera opressiva, horror clássico, retrô cult e terror psicológico.",
    color: "#e11d48",
  },
  puzzle: {
    id: "puzzle",
    name: "Puzzles Crípticos & Investigação",
    short: "Puzzles",
    description: "Jogos de caderninho: dedução, mistério e lógica sem mão na roda.",
    color: "#06b6d4",
  },
  indie: {
    id: "indie",
    name: "Indies Autorais & Narrativa Contemplativa",
    short: "Indies Autorais",
    description: "Obras independentes com identidade visual forte e propostas artísticas.",
    color: "#66c0f4",
  },
  roguelite: {
    id: "roguelite",
    name: "Roguelites & Arcade",
    short: "Roguelites",
    description: "Runs curtas, builds e o famoso 'só mais uma'.",
    color: "#eab308",
  },
  sim: {
    id: "sim",
    name: "Simulação, Corrida & Cozy",
    short: "Simulação",
    description: "Simuladores, corrida, gestão e jogos aconchegantes.",
    color: "#14b8a6",
  },
  tools: {
    id: "tools",
    name: "Ferramentas Criativas & Software",
    short: "Ferramentas",
    description: "Softwares e utilitários: sinal de quem também cria.",
    color: "#94a3b8",
  },
  other: {
    id: "other",
    name: "Outros / Não classificados",
    short: "Outros",
    description: "Títulos sem afinidade clara com os pilares principais.",
    color: "#475569",
  },
};

export const PILLAR_ORDER: PillarId[] = [
  "survival",
  "souls",
  "coop",
  "narrative",
  "horror",
  "puzzle",
  "indie",
  "roguelite",
  "sim",
  "tools",
  "other",
];

/** Normaliza nomes para comparação: minúsculas, sem ™®©, sem pontuação. */
export function normalizeTitle(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[™®©]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Catálogo curado. Casa quando o nome normalizado é igual à chave ou começa com "chave ".
const KNOWN: Record<Exclude<PillarId, "other">, string[]> = {
  survival: [
    "valheim", "project zomboid", "icarus", "enshrouded", "the forest", "sons of the forest", "raft",
    "abiotic factor", "subnautica", "the long dark", "don t starve", "green hell", "core keeper",
    "v rising", "blight survival", "permafrost", "light no fire", "necesse", "grounded", "7 days to die",
    "rust", "ark", "conan exiles", "windrose", "outward", "misery", "pacific drive", "frostpunk",
    "besiege", "state of decay", "the planet crafter", "satisfactory", "terraria", "palworld",
    "once human", "dune awakening", "soulmask", "nightingale", "sunkenland", "medieval dynasty",
    "dying light", "the infected", "aska", "len s island", "smalland", "stranded deep",
    "kerbal space program", "factorio", "rimworld", "oxygen not included", "dome keeper", "valheim",
  ],
  souls: [
    "elden ring", "dark souls", "hollow knight", "lords of the fallen", "sekiro", "lies of p",
    "remnant", "nine sols", "blasphemous", "death s door", "sifu", "titan souls", "katana zero",
    "phantom blade zero", "kunitsu gami", "tunic", "hi fi rush", "armored core", "wuchang",
    "black myth wukong", "mortal kombat", "cuphead", "the messenger", "gato roboto", "hyper light drifter",
    "metal slug", "mullet mad jack", "hotline miami", "superhot", "devil may cry", "nioh", "thymesia",
    "steelrising", "salt and sanctuary", "stellar blade", "doom", "ultrakill", "ninja gaiden",
    "hell is us", "metal gear", "god of war", "dark souls ii", "bloodborne", "the surge", "mouse p i",
    "ori and the", "aeterna noctis", "ender lilies", "prince of persia", "bayonetta",
  ],
  coop: [
    "arc raiders", "counter strike", "pubg", "deadlock", "gtfo", "the finals", "it takes two", "a way out",
    "peak", "we were here", "overcooked", "among us", "left 4 dead", "deep rock galactic", "halo",
    "hunt showdown", "escape from tarkov", "helldivers", "lethal company", "r e p o", "payday",
    "ready or not", "battlefield", "apex legends", "tom clancy s rainbow six", "valorant", "dota 2",
    "team fortress", "marathon", "split fiction", "sea of thieves", "dead by daylight", "war thunder",
    "battlestar galactica deadlock", "half life 2 deathmatch", "half life deathmatch",
  ],
  narrative: [
    "red dead redemption", "clair obscur", "grand theft auto", "the last of us", "control", "the witcher",
    "dispatch", "alan wake", "days gone", "cyberpunk 2077", "mass effect", "baldur s gate",
    "kingdom come", "death stranding", "fable", "final fantasy", "metaphor", "persona", "dishonored",
    "bioshock", "half life", "black mesa", "fallout", "the elder scrolls", "tomb raider", "mad max",
    "middle earth", "batman", "assassin s creed", "hitman", "max payne", "metro", "heavy rain",
    "life is strange", "disco elysium", "psychonauts", "chrono trigger", "trails in the sky",
    "dragon age", "ghost of tsushima", "horizon", "marvel s spider man", "uncharted", "detroit",
    "a plague tale", "hellblade", "marvel s guardians", "star wars", "mafia", "sleeping dogs",
    "watch dogs", "borderlands", "far cry", "enslaved", "remember me", "bully", "lara croft",
    "lego batman", "spec ops", "call of juarez", "quantum break", "the outer worlds", "monster hunter",
    "red dead", "dragon quest", "yakuza", "like a dragon", "nier", "kingdom hearts", "avowed",
    "indiana jones", "control ultimate", "nobody saves the world",
  ],
  horror: [
    "silent hill", "resident evil", "still wakes the deep", "mouthwashing", "signalis", "crow country",
    "fear hunger", "dino crisis", "dead space", "little nightmares", "inside", "limbo", "outlast",
    "amnesia", "layers of fear", "alien isolation", "darkwood", "phasmophobia", "f e a r",
    "doki doki literature club", "the mortuary assistant", "iron lung", "fobia", "bulb boy", "cultic",
    "visage", "the callisto protocol", "the evil within", "until dawn", "the quarry", "madison",
    "no i m not a human", "burnhouse lane", "enigma of fear", "the last nightmary", "hellslave",
    "the deed", "dredge", "concrete burial", "lethal", "sorry we re closed", "fatal frame",
  ],
  puzzle: [
    "cocoon", "blue prince", "the witness", "the talos principle", "chants of sennaar",
    "the case of the golden idol", "baba is you", "return of the obra dinn", "lorelei and the laser eyes",
    "portal", "outer wilds", "fez", "braid", "the you quiz", "lacuna", "the crimson diamond",
    "unboxing the cryptic killer", "papers please", "her story", "inscryption", "superliminal",
    "the room", "gorogoa", "opus magnum", "shadows of doubt", "duskwood", "strange horticulture",
    "the forgotten city", "call of the sea", "aperture desk job", "the roottrees are dead",
    "iq under construction", "12 is better than 6", "the rise of the golden idol", "tetris",
    "mind over magnet", "obra dinn", "riven", "myst", "animal well", "isles of sea and sky",
  ],
  indie: [
    "1000xresist", "keeper", "the pathless", "sword of the sea", "spiritfarer", "jusant", "norco",
    "pentiment", "kentucky route zero", "omori", "firewatch", "what remains of edith finch", "journey",
    "flower", "abzu", "gris", "stray", "toem", "the gunk", "cairn", "owlboy", "alba", "a short hike",
    "florence", "hayfever", "cabernet", "over the hill", "celeste", "far lone sails", "eets", "minit",
    "the last campfire", "finding paradise", "to the moon", "undertale", "cat quest", "unpacking",
    "before your eyes", "pipistrello and the cursed yoyo", "exo one", "this is no cave", "lisa",
    "another crab s treasure", "ghost of a tale", "neverway", "kiki", "contrast", "beat cop",
    "easy delivery co", "a lighthouse tale", "lost in tandem", "the bird of the north", "sable",
    "tchia", "venba", "a space for the unbound", "coffee talk", "night in the woods", "oxenfree",
    "hollow cocoon", "turi kaaopra", "turi kaapora", "calanguero", "outlive 25", "aviaozinho do trafico",
    "kintsugi", "big walk", "bokura", "witchbrook",
  ],
  roguelite: [
    "vampire survivors", "risk of rain", "balatro", "slay the spire", "brotato", "hades", "megabonk",
    "dead cells", "the binding of isaac", "into the breach", "darkest dungeon", "enter the gungeon",
    "crypt of the necrodancer", "ship of fools", "moonlighter", "cult of the lamb", "nova drift",
    "20 minutes till dawn", "halls of torment", "rogue legacy", "spelunky", "noita", "monster train",
    "loop hero", "returnal", "deep dish dungeon", "absolum", "ball x pit", "blue revolver",
    "cobalt core", "peglin", "luck be a landlord", "wizard of legend",
  ],
  sim: [
    "ale tale tavern", "fast food simulator", "dirt rally", "wrc", "forza horizon", "assetto corsa",
    "i am bread", "surgeon simulator", "house flipper", "car mechanic simulator", "euro truck",
    "stardew valley", "my summer car", "keep driving", "flatout", "need for speed", "disney speedstorm",
    "the crew", "mudrunner", "cities skylines", "planet coaster", "rollercoaster tycoon", "two point",
    "powerwash", "farming simulator", "parking garage rally circuit", "initial drift online", "drift86",
    "barro gt", "911 operator", "graveyard keeper", "happy s humble burger farm", "fallout shelter",
    "geoguessr", "hobby horse", "mining mechs", "kitchen wars", "agx gp", "wheelmates", "slipways",
    "supermarket simulator", "gas station simulator", "bloons td", "field of glory", "fantasy general",
  ],
  tools: [
    "aseprite", "pixel art academy", "lossless scaling", "wallpaper engine", "rpg maker", "blender",
    "steam controller", "steam frame", "steam machine", "steam deck", "soundpad", "spacedesk",
  ],
};

const KNOWN_LOOKUP: [string, PillarId][] = (Object.keys(KNOWN) as (keyof typeof KNOWN)[])
  .flatMap((p) => KNOWN[p].map((k) => [normalizeTitle(k), p] as [string, PillarId]))
  // Chaves mais longas primeiro: "the last campfire" não pode cair em "the last of us".
  .sort((a, b) => b[0].length - a[0].length);

function knownPillar(name: string): PillarId | null {
  const n = normalizeTitle(name);
  for (const [key, pillar] of KNOWN_LOOKUP) {
    if (n === key || n.startsWith(key + " ")) return pillar;
  }
  return null;
}

// Tags da Steam (inglês) -> pilar e peso.
const TAG_MAP: Record<string, [PillarId, number][]> = {
  "Survival": [["survival", 3]],
  "Open World Survival Craft": [["survival", 4]],
  "Crafting": [["survival", 2]],
  "Base Building": [["survival", 2]],
  "Sandbox": [["survival", 2]],
  "Building": [["survival", 1]],
  "Colony Sim": [["survival", 2], ["sim", 1]],
  "Zombies": [["survival", 1], ["horror", 1]],
  "Souls-like": [["souls", 4]],
  "Difficult": [["souls", 2]],
  "Metroidvania": [["souls", 3]],
  "Hack and Slash": [["souls", 2]],
  "Character Action Game": [["souls", 2]],
  "Boss Rush": [["souls", 2]],
  "Precision Platformer": [["souls", 1], ["indie", 1]],
  "Fighting": [["souls", 2]],
  "Extraction Shooter": [["coop", 4]],
  "PvP": [["coop", 2]],
  "PvE": [["coop", 1]],
  "Online Co-Op": [["coop", 2]],
  "Co-op": [["coop", 2]],
  "Team-Based": [["coop", 2]],
  "Tactical": [["coop", 2]],
  "Battle Royale": [["coop", 3]],
  "Competitive": [["coop", 2]],
  "Hero Shooter": [["coop", 3]],
  "MOBA": [["coop", 3]],
  "Massively Multiplayer": [["coop", 2]],
  "Story Rich": [["narrative", 3]],
  "RPG": [["narrative", 2]],
  "Action RPG": [["narrative", 2], ["souls", 1]],
  "JRPG": [["narrative", 3]],
  "CRPG": [["narrative", 3]],
  "Open World": [["narrative", 2]],
  "Choices Matter": [["narrative", 2]],
  "Cinematic": [["narrative", 2]],
  "Third-Person Shooter": [["narrative", 1]],
  "Stealth": [["narrative", 1]],
  "Immersive Sim": [["narrative", 2]],
  "Horror": [["horror", 3]],
  "Psychological Horror": [["horror", 4]],
  "Survival Horror": [["horror", 4]],
  "Lovecraftian": [["horror", 2]],
  "Gore": [["horror", 1]],
  "Thriller": [["horror", 1]],
  "Puzzle": [["puzzle", 3]],
  "Detective": [["puzzle", 3]],
  "Mystery": [["puzzle", 2]],
  "Investigation": [["puzzle", 3]],
  "Logic": [["puzzle", 2]],
  "Point & Click": [["puzzle", 2]],
  "Puzzle Platformer": [["puzzle", 2]],
  "Atmospheric": [["indie", 1]],
  "Beautiful": [["indie", 1]],
  "Hand-drawn": [["indie", 2]],
  "Walking Simulator": [["indie", 3]],
  "Emotional": [["indie", 2]],
  "Artistic": [["indie", 2]],
  "Narrative": [["indie", 1]],
  "Interactive Fiction": [["indie", 2]],
  "Visual Novel": [["indie", 2]],
  "Short": [["indie", 1]],
  "Exploration": [["indie", 1]],
  "Indie": [["indie", 1]],
  "Roguelike": [["roguelite", 3]],
  "Roguelite": [["roguelite", 3]],
  "Action Roguelike": [["roguelite", 4]],
  "Roguelike Deckbuilder": [["roguelite", 4]],
  "Deckbuilding": [["roguelite", 2]],
  "Card Game": [["roguelite", 1]],
  "Bullet Hell": [["roguelite", 2]],
  "Arcade": [["roguelite", 1]],
  "Auto Battler": [["roguelite", 2]],
  "Simulation": [["sim", 2]],
  "Racing": [["sim", 3]],
  "Driving": [["sim", 2]],
  "Automobile Sim": [["sim", 3]],
  "Farming Sim": [["sim", 3]],
  "Life Sim": [["sim", 2]],
  "Management": [["sim", 2]],
  "Cozy": [["sim", 2]],
  "Relaxing": [["sim", 1]],
  "Strategy": [["sim", 1]],
  "Tower Defense": [["sim", 2]],
  "City Builder": [["sim", 3]],
  "Job Simulator": [["sim", 3]],
  "Utilities": [["tools", 4]],
  "Design & Illustration": [["tools", 4]],
  "Software": [["tools", 4]],
  "Animation & Modeling": [["tools", 4]],
  "Game Development": [["tools", 4]],
  "Audio Production": [["tools", 4]],
};

export function classifyGame(name: string, tags: string[] = []): PillarId {
  const known = knownPillar(name);
  if (known) return known;
  if (!tags.length) return "other";
  const score = new Map<PillarId, number>();
  tags.slice(0, 12).forEach((tag, i) => {
    const rank = 1 + (12 - i) / 12; // tags mais votadas pesam mais
    for (const [pillar, w] of TAG_MAP[tag] ?? []) score.set(pillar, (score.get(pillar) ?? 0) + w * rank);
  });
  let best: PillarId = "other";
  let bestScore = 2; // limiar mínimo
  for (const [pillar, s] of score) if (s > bestScore) [best, bestScore] = [pillar, s];
  // "Narrativa & RPG" é o pilar dos jogos de alto orçamento; narrativa indie é autoral.
  if (best === "narrative" && tags.includes("Indie")) return "indie";
  return best;
}
