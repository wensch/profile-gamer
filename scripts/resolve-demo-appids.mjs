// Descobre o appid da Steam de cada jogo do perfil demo (Aceitavel) e grava
// packages/core/src/steam/demo/aceitavel.appids.ts. Rodar uma vez (precisa de rede):
//   node scripts/build-demo-seed.mjs dossie.txt
//   node scripts/resolve-demo-appids.mjs
//
// Wishlist: GetWishlist do próprio perfil (público) + nomes via GetItems.
// Biblioteca: busca da loja (storesearch) com casamento exato do nome normalizado.
// Node puro, sem dependências.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib.mjs";

const STEAM_ID = "76561198202813957";
const seedPath = resolve(root, "packages/core/src/steam/demo/aceitavel.seed.ts");
const outPath = resolve(root, "packages/core/src/steam/demo/aceitavel.appids.ts");

const seed = readFileSync(seedPath, "utf8");
const grab = (name) => JSON.parse(seed.match(new RegExp(`export const ${name}[^=]*= (\\[.*\\]);`))[1]);
const played = grab("ACEITAVEL_PLAYED").map((r) => r[0]);
const backlog = grab("ACEITAVEL_BACKLOG");
const wishlist = grab("ACEITAVEL_WISHLIST").map((r) => r[1]);

const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[™®©]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { "User-Agent": "profile-gamer/1.0" } });
    if (res.ok) return res.json();
    await sleep(1500 * (i + 1));
  }
  return null;
}
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

const byName = new Map(); // nome normalizado -> appid

// 1. Wishlist ao vivo
const wl = await getJson(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${STEAM_ID}`);
const wlIds = (wl?.response?.items ?? []).map((i) => i.appid);
for (let i = 0; i < wlIds.length; i += 100) {
  for (const language of ["brazilian", "english"]) {
    const payload = {
      ids: wlIds.slice(i, i + 100).map((appid) => ({ appid })),
      context: { language, country_code: "BR", steam_realm: 1 },
      data_request: {},
    };
    const data = await getJson(
      `https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(JSON.stringify(payload))}`,
    );
    for (const it of data?.response?.store_items ?? []) if (it.name) byName.set(norm(it.name), it.appid);
  }
}
console.log(`wishlist ao vivo: ${wlIds.length} appids`);

// 2. Biblioteca e o que sobrou: busca na loja
const pending = [...new Set([...played, ...backlog, ...wishlist])].filter((n) => !byName.has(norm(n)));
let found = 0;
await mapLimit(pending, 4, async (name) => {
  const term = name.replace(/[™®©]/g, "");
  const data = await getJson(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=english&cc=BR`,
  );
  const items = data?.items ?? [];
  const hit = items.find((it) => norm(it.name) === norm(name));
  if (hit) {
    byName.set(norm(name), hit.id);
    found++;
  }
});
console.log(`busca na loja: ${found}/${pending.length} encontrados`);

const all = [...new Set([...played, ...backlog, ...wishlist])];
const map = {};
for (const n of all) {
  const id = byName.get(norm(n));
  if (id) map[n] = id;
}
writeFileSync(
  outPath,
  `// GERADO por scripts/resolve-demo-appids.mjs. Nome do jogo (como no dossiê) -> appid da Steam.\n` +
    `export const ACEITAVEL_APPIDS: Record<string, number> = ${JSON.stringify(map)};\n`,
);
console.log(`${Object.keys(map).length}/${all.length} jogos com appid -> ${outPath}`);
