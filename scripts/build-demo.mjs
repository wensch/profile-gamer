// Gera o perfil de exemplo (persona fictícia "PixelNômade") — 100% inventado.
// Biblioteca, horas, conquistas e wishlist abaixo foram escritos à mão para este app:
// não vêm de nenhum perfil real. Só os appids (capas) e os preços da wishlist são
// buscados na loja pública da Steam. Rodar quando mudar a lista (precisa de rede):
//   node scripts/build-demo.mjs
// Grava packages/core/src/steam/demo/exemplo.seed.ts e exemplo.appids.ts.
// Node puro, sem dependências.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib.mjs";

// Persona: exploradora de mundos. Ama espaço, faroeste e indies caprichados,
// encara um terror de vez em quando e fecha 100% quando se apaixona.
// [nome, horas, conquistas obtidas | null, total | null]
const PLAYED = [
  ["Stardew Valley", 687, 40, 40],
  ["No Man's Sky", 640, 29, 34],
  ["Red Dead Redemption 2", 465, 51, 51],
  ["Terraria", 410, 71, 88],
  ["Deep Rock Galactic", 260, 98, 160],
  ["Baldur's Gate 3", 160, 31, 54],
  ["Hollow Knight", 164, 63, 63],
  ["Satisfactory", 130, 40, 72],
  ["Hades", 141, 49, 49],
  ["Slay the Spire", 120, 38, 46],
  ["Subnautica", 105, 15, 15],
  ["Cyberpunk 2077", 70, 30, 57],
  ["Balatro", 65, 24, 30],
  ["Kerbal Space Program", 60, 0, 0],
  ["Dead Cells", 90, 70, 122],
  ["The Witcher 3: Wild Hunt", 100, 52, 78],
  ["Phasmophobia", 80, 19, 26],
  ["RimWorld", 75, null, null],
  ["Factorio", 70, 25, 39],
  ["Risk of Rain 2", 50, 81, 120],
  ["Outer Wilds", 52, 31, 31],
  ["Celeste", 45, 31, 32],
  ["Palworld", 55, 20, 33],
  ["Monster Hunter: World", 45, 29, 51],
  ["Sekiro: Shadows Die Twice", 40, 22, 34],
  ["DEATH STRANDING DIRECTOR'S CUT", 50, 31, 61],
  ["Don't Starve Together", 40, 18, 45],
  ["Starfield", 40, 21, 50],
  ["Oxygen Not Included", 55, 15, 44],
  ["Sea of Thieves", 50, 70, 230],
  ["Cult of the Lamb", 40, 47, 47],
  ["Vampire Survivors", 45, 140, 239],
  ["Elite Dangerous", 30, null, null],
  ["Grounded", 30, 30, 85],
  ["Rocket League", 40, 70, 88],
  ["Lethal Company", 35, null, null],
  ["Hunt: Showdown 1896", 35, 12, 60],
  ["Disco Elysium", 40, 36, 45],
  ["Dave the Diver", 30, 43, 43],
  ["Cuphead", 30, 20, 30],
  ["Lies of P", 30, 18, 42],
  ["Everspace 2", 20, 25, 60],
  ["Brotato", 25, 60, 156],
  ["The Forest", 30, 25, 40],
  ["Sons Of The Forest", 25, 18, 43],
  ["Abiotic Factor", 20, 14, 30],
  ["Raft", 20, 21, 41],
  ["Ori and the Will of the Wisps", 20, 32, 46],
  ["Enter the Gungeon", 20, 30, 54],
  ["Tunic", 15, 18, 26],
  ["Inscryption", 25, 20, 28],
  ["Resident Evil 4", 25, 26, 42],
  ["Alien: Isolation", 20, 20, 50],
  ["Dead Space", 15, 17, 40],
  ["Spiritfarer", 15, 20, 36],
  ["Portal 2", 15, 51, 51],
  ["It Takes Two", 15, 15, 20],
  ["Dredge", 12, 37, 37],
  ["Return of the Obra Dinn", 10, 4, 6],
  ["Animal Well", 10, 8, 15],
  ["Hi-Fi RUSH", 15, 30, 60],
  ["Blasphemous", 10, 12, 40],
  ["Firewatch", 5, 10, 17],
  ["Untitled Goose Game", 5, 14, 14],
  ["A Short Hike", 4, 7, 7],
  ["Unpacking", 4, 30, 30],
  ["Webfishing", 6, null, null],
  ["Among Us", 10, 15, 37],
  ["Counter-Strike 2", 30, null, null],
  ["Wildfrost", 8, 10, 59],
];

// Comprados e nunca abertos (o backlog de toda pessoa).
const BACKLOG = [
  "Pentiment", "Outer Wilds: Echoes of the Eye", "Citizen Sleeper", "Norco", "Chants of Sennaar", "Sable",
  "Heaven's Vault", "Signalis", "Iron Lung", "Darkwood", "Amnesia: The Bunker", "SOMA", "Prey",
  "Dishonored 2", "Deathloop", "Control Ultimate Edition", "Alan Wake 2", "The Outer Worlds: Spacer's Choice Edition", "Mass Effect Legendary Edition",
  "Star Wars Jedi: Survivor", "Dyson Sphere Program", "Timberborn", "Frostpunk", "Against the Storm",
  "Dorfromantik", "Islanders", "Townscaper", "Mini Motorways", "Opus Magnum", "Baba Is You", "The Witness",
  "Return to Monkey Island", "Thimbleweed Park", "Kentucky Route Zero: TV Edition", "Gris", "Journey",
  "Hyper Light Drifter", "Katana ZERO", "Hotline Miami", "Noita", "Spelunky 2", "Into the Breach",
  "FTL: Faster Than Light", "Darkest Dungeon", "Monster Train", "Loop Hero", "Inscryption",
  "Death's Door", "Shovel Knight: Treasure Trove", "Owlboy", "Rain World", "Ender Lilies: Quietus of the Knights",
  "Salt and Sanctuary", "Nioh 2 – The Complete Edition", "Dark Souls III", "ELDEN RING", "Lords of the Fallen",
  "Hellblade: Senua's Sacrifice", "Ghost of Tsushima DIRECTOR'S CUT", "Horizon Zero Dawn Complete Edition",
  "Days Gone", "Mad Max", "Fallout: New Vegas", "Fallout 4", "The Elder Scrolls V: Skyrim Special Edition",
  "Kingdom Come: Deliverance", "Divinity: Original Sin 2 - Definitive Edition", "Pillars of Eternity II: Deadfire",
  "Pathfinder: Wrath of the Righteous - Enhanced Edition", "XCOM 2", "Civilization VI", "Stellaris",
  "Crusader Kings III", "Cities: Skylines", "Planet Coaster", "Two Point Hospital", "PowerWash Simulator",
  "House Flipper", "Euro Truck Simulator 2", "Microsoft Flight Simulator 40th Anniversary Edition",
  "Hard West", "Desperados III", "Weird West", "Call of Juarez: Gunslinger", "West of Dead",
  "Wobbly Life", "Human Fall Flat", "Overcooked! 2", "Moving Out", "Pummel Party",
];

// [prioridade, nome] — preço e se está à venda vêm da loja (cc=br).
const WISHLIST = [
  [1, "Hollow Knight: Silksong"], [2, "Subnautica 2"], [3, "Hades II"], [4, "Slay the Spire 2"],
  [6, "Lunacid"], [7, "Hytale"], [8, "Light No Fire"],
  [9, "Kingdom Come: Deliverance II"], [10, "Clair Obscur: Expedition 33"], [11, "Blue Prince"],
  [12, "Ghost of Yōtei"], [13, "Metaphor: ReFantazio"], [14, "Ori and the Blind Forest: Definitive Edition"],
  [15, "Planet Crafter"], [16, "Outpost: Infinity Siege"], [17, "Jusant"], [18, "Sifu"], [19, "Cocoon"],
  [20, "Tchia"], [21, "Venba"], [22, "Sea of Stars"], [23, "Chained Echoes"], [24, "Octopath Traveler II"], [25, "Lies of P: Overture"],
  [26, "Silent Hill 2"], [27, "Still Wakes the Deep"], [28, "Crow Country"],
  [29, "Mouthwashing"], [30, "Ultrakill"], [31, "Shadows of Doubt"], [32, "Manor Lords"], [33, "Frostpunk 2"],
  [35, "The Planet Crafter"], [36, "Astroneer"], [37, "Starbound"],
  [38, "Dune: Awakening"], [39, "Deep Rock Galactic: Survivor"], [41, "Wylde Flowers"],
  [42, "Fields of Mistria"], [43, "Coral Island"], [44, "Haunted Chocolatier"], [45, "Witchbrook"],
];

const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[™®©]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(name) {
  for (let i = 0; i < 3; i++) {
    const res = await fetch(
      `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(name)}&cc=br&l=english`,
      { headers: { "User-Agent": "profile-gamer/1.0" } },
    ).catch(() => null);
    if (res?.ok) {
      const items = (await res.json()).items ?? [];
      const n = norm(name);
      // Nome exato; senão a edição que começa com o nome (ex.: "... - GOTY Edition").
      const exact = items.find((it) => norm(it.name) === n);
      if (exact) return exact;
      const ed = items.find((it) => norm(it.name).startsWith(n + " "));
      if (ed) console.log(`~ ${name} -> ${ed.name}`);
      return ed ?? null;
    }
    await sleep(1500 * (i + 1));
  }
  return null;
}

const unique = (xs) => [...new Set(xs)];
const playedNames = new Set(PLAYED.map((p) => p[0]));
const backlog = unique(BACKLOG).filter((n) => !playedNames.has(n));

const appids = {};
const found = new Map();
const all = unique([...PLAYED.map((p) => p[0]), ...backlog, ...WISHLIST.map((w) => w[1])]);
for (const name of all) {
  const it = await search(name);
  if (it) {
    appids[name] = it.id;
    found.set(name, it);
  } else console.warn("sem appid:", name);
  await sleep(250);
}

// Só entra quem existe na loja (capa garantida). Na wishlist, sem preço = não lançado.
const played = PLAYED.filter(([n]) => appids[n]).map(([n, h, u, t]) => [n, h * 60, t ? u : null, t || null]);
const back = backlog.filter((n) => appids[n]);
const ownedSet = new Set([...played.map((p) => p[0]), ...back]);
const wishlist = WISHLIST.filter(([, n]) => appids[n] && !ownedSet.has(n)).map(([p, n]) => {
  const price = found.get(n)?.price?.final ?? null;
  return [p, n, price, 0];
});

const header = `// GERADO por scripts/build-demo.mjs. Persona fictícia (PixelNômade): biblioteca, horas,
// conquistas e wishlist inventadas para o app; não vêm de nenhum perfil real. Não edite à mão.
//
// played:   [nome, minutos, conquistasObtidas | null, conquistasTotais | null]
// backlog:  nomes com 0 minutos
// wishlist: [prioridade, nome, preçoEmCentavos | null (sem preço / não lançado), gratuito (0|1)]
`;
writeFileSync(
  resolve(root, "packages/core/src/steam/demo/exemplo.seed.ts"),
  `${header}
export const DEMO_PLAYED: [string, number, number | null, number | null][] = ${JSON.stringify(played)};

export const DEMO_BACKLOG: string[] = ${JSON.stringify(back)};

export const DEMO_WISHLIST: [number, string, number | null, 0 | 1][] = ${JSON.stringify(wishlist)};
`,
);
writeFileSync(
  resolve(root, "packages/core/src/steam/demo/exemplo.appids.ts"),
  `// GERADO por scripts/build-demo.mjs. Nome do jogo -> appid da Steam (busca pública da loja).
export const DEMO_APPIDS: Record<string, number> = ${JSON.stringify(appids)};
`,
);
console.log(`jogados ${played.length} · backlog ${back.length} · wishlist ${wishlist.length} · appids ${Object.keys(appids).length}`);
