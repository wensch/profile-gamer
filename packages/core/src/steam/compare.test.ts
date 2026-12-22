import { describe, expect, it } from "vitest";
import { analyzeProfile } from "./analyze";
import { compareDossiers, compareShareText } from "./compare";
import { buildDemoProfile } from "./demo/exemplo";
import type { Dossier } from "./types";

const a = analyzeProfile(buildDemoProfile());

/** Outro jogador: só os 3 primeiros jogos do exemplo, com metade das horas. */
function friend(): Dossier {
  const raw = buildDemoProfile();
  raw.profile = { ...raw.profile, personaName: "Amigo" };
  raw.library = raw.library.slice(0, 3).map((g) => ({ ...g, minutes: Math.floor(g.minutes / 2) }));
  return analyzeProfile(raw);
}

describe("comparar com o meu", () => {
  it("o mesmo perfil dos dois lados: 100% de afinidade, tudo em comum, sem vencedor", () => {
    const c = compareDossiers(a, a);
    expect(c.affinity).toBe(100);
    expect(c.commonCount).toBe(a.library.length);
    expect(c.rows.every((r) => r.winner === null)).toBe(true);
    expect(c.verdict).toBe("Almas gêmeas do controle");
  });

  it("acha os jogos em comum e quem leva cada linha", () => {
    const b = friend();
    const c = compareDossiers(a, b);
    expect(c.commonCount).toBe(3);
    expect(c.common.length).toBeLessThanOrEqual(12);
    for (const g of c.common) expect(g.b).toBeLessThanOrEqual(g.a);
    expect(c.rows.find((r) => r.label === "Horas jogadas")?.winner).toBe("a");
    expect(c.affinity).toBeGreaterThanOrEqual(0);
    expect(c.affinity).toBeLessThanOrEqual(100);
    for (const p of c.pillars) expect(p.a + p.b).toBeGreaterThan(0);
  });

  it("biblioteca vazia: afinidade 0, nada em comum, texto sem 'jogos em comum'", () => {
    const raw = buildDemoProfile();
    raw.library = [];
    const empty = analyzeProfile(raw);
    const c = compareDossiers(a, empty);
    expect(c.affinity).toBe(0);
    expect(c.commonCount).toBe(0);
    const text = compareShareText(a, empty, c);
    expect(text).toContain("0% de afinidade");
    expect(text).not.toContain("em comum");
  });

  it("texto de compartilhar usa plural certo", () => {
    const b = friend();
    const text = compareShareText(a, b, compareDossiers(a, b));
    expect(text).toContain(" x Amigo:");
    expect(text).toContain("3 jogos em comum");
  });
});
