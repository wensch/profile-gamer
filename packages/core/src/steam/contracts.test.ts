// Contratos que não podem quebrar em silêncio: links já compartilhados (/p/<slug>), o formato
// compactado que o servidor manda ao navegador e o corte das listas na primeira carga.
import { describe, expect, it } from "vitest";
import { analyzeProfile } from "./analyze";
import { buildDemoProfile } from "./demo/exemplo";
import { normalizeTitle } from "./pillars";
import { packDossier, trimDossier, unpackDossier } from "./slim";
import { parseSteamInput } from "./steamid";

const ID = "76561198202813957";

describe("parseSteamInput (links e buscas)", () => {
  it.each([
    [ID, { kind: "id64", value: ID }],
    [`https://steamcommunity.com/profiles/${ID}/`, { kind: "id64", value: ID }],
    ["https://steamcommunity.com/id/wensch/", { kind: "vanity", value: "wensch" }],
    ["steamcommunity.com/id/mdnts", { kind: "vanity", value: "mdnts" }],
    ["id/wensch", { kind: "vanity", value: "wensch" }],
    [" wensch ", { kind: "vanity", value: "wensch" }],
    [encodeURIComponent("https://steamcommunity.com/id/wensch/"), { kind: "vanity", value: "wensch" }],
    ["exemplo", { kind: "demo", value: "exemplo" }],
    ["demo", { kind: "demo", value: "exemplo" }],
    // código de amigo e SteamID3 viram o mesmo SteamID64
    ["242548229", { kind: "id64", value: ID }],
    ["[U:1:242548229]", { kind: "id64", value: ID }],
  ])("%s", (input, expected) => {
    expect(parseSteamInput(input)).toEqual(expected);
  });

  // O proxy responde 404 para estes (não parecem perfil): o teste guarda essa regra.
  it.each(["", "   ", "%", "%25", "x", "a b", "<script>", "javascript:alert(1)", "https://facebook.com/wensch", "store.steampowered.com/app/413150"])(
    "inválido: %j",
    (input) => {
      expect(parseSteamInput(input)).toBeNull();
    },
  );
});

describe("pack/unpack do dossiê", () => {
  const dossier = analyzeProfile(buildDemoProfile());

  it("volta igual depois de compactar (capas, listas, totais)", () => {
    const back = unpackDossier(packDossier(dossier));
    expect(back.library.length).toBe(dossier.library.length);
    expect(back.wishlist.length).toBe(dossier.wishlist.length);
    back.library.forEach((g, i) => {
      const orig = dossier.library[i];
      expect(g.headerImage).toBe(orig.headerImage);
      expect(g.art?.header ?? null).toBe(orig.art?.header ?? null);
      expect(g.art?.capsule ?? null).toBe(orig.art?.capsule ?? null);
    });
    expect("packed" in back).toBe(false);
  });

  it("dossiê não compactado passa direto", () => {
    expect(unpackDossier(dossier)).toBe(dossier);
  });
});

describe("trimDossier (primeira carga leve)", () => {
  const dossier = analyzeProfile(buildDemoProfile());

  it("perfil pequeno vai inteiro, sem listTotals", () => {
    const small = { ...dossier, library: dossier.library.slice(0, 50), wishlist: dossier.wishlist.slice(0, 20) };
    const t = trimDossier(small);
    expect(t).toBe(small);
    expect(t.listTotals).toBeUndefined();
  });

  it("perfil grande: totais reais e jogos citados continuam", () => {
    const t = trimDossier(dossier, null, 10);
    expect(t.listTotals).toEqual({ library: dossier.library.length, wishlist: dossier.wishlist.length });
    expect(t.library.length).toBeLessThan(dossier.library.length);
    const kept = new Set([...t.library, ...t.wishlist].map((g) => normalizeTitle(g.name)));
    const cited = [
      ...dossier.metrics.top7.map((g) => g.name),
      ...dossier.topWishlist.map((g) => g.name),
      ...dossier.playedPillars.flatMap((p) => p.games.map((g) => g.name)),
    ];
    for (const name of cited) expect(kept, name).toContain(normalizeTitle(name));
  });

  it("leva a primeira página do explorador (mais horas e maior prioridade)", () => {
    const t = trimDossier(dossier, null, 10);
    const byHours = [...dossier.library].sort((a, b) => b.minutes - a.minutes).slice(0, 10);
    for (const g of byHours) expect(t.library).toContain(g);
    const byPriority = [...dossier.wishlist].sort((a, b) => a.priority - b.priority).slice(0, 10);
    for (const w of byPriority) expect(t.wishlist).toContain(w);
  });

  it("nomes citados em `extra` (ex.: leitura da IA) também ficam", () => {
    const last = [...dossier.wishlist].sort((a, b) => b.priority - a.priority)[0];
    const t = trimDossier(dossier, { recommendations: [{ name: last.name }] }, 10);
    expect(t.wishlist.map((w) => w.name)).toContain(last.name);
  });
});

describe("arquétipo", () => {
  it("nenhum título repete palavra seguida", async () => {
    const src = await import("node:fs").then((fs) => fs.readFileSync(new URL("./analyze.ts", import.meta.url), "utf8"));
    const table = (name: string) =>
      Object.fromEntries([...src.split(`const ${name}`)[1].split("};")[0].matchAll(/(\w+): "([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const noun = table("NOUN");
    const adj = table("ADJECTIVE");
    for (const k of Object.keys(noun)) expect(noun[k].split(" ").at(-1)).not.toBe(adj[k]);
  });
});
