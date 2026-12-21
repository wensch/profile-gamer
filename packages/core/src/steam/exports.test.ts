import { describe, expect, it } from "vitest";
import { aiInputHash, parseAiReading } from "./ai";
import { analyzeProfile } from "./analyze";
import { buildDemoProfile } from "./demo/exemplo";
import { dossierToMarkdown, dossierToText } from "./markdown";

const dossier = analyzeProfile(buildDemoProfile());

describe("exportação .md/.txt", () => {
  it("lista todos os jogos da biblioteca e da wishlist", () => {
    for (const out of [dossierToMarkdown(dossier), dossierToText(dossier)]) {
      for (const g of dossier.library) expect(out).toContain(g.name);
      for (const w of dossier.wishlist) expect(out).toContain(w.name);
    }
  });
});

describe("números do perfil de exemplo", () => {
  // Retrato: se mudar, foi a análise que mudou. Confira se é de propósito e atualize.
  it("métricas e arquétipo estáveis", () => {
    expect({
      title: dossier.archetype.title,
      library: dossier.library.length,
      wishlist: dossier.wishlist.length,
      metrics: dossier.metrics,
      pillars: dossier.playedPillars.map((p) => [p.id, p.minutes]),
    }).toMatchSnapshot();
  });
});

describe("leitura da IA", () => {
  const owned = dossier.library[0].name;
  const wished = dossier.wishlist[0].name;
  const base = {
    headline: "Título",
    profileType: { name: "Tipo", description: "Descrição" },
    strengths: ["a", "b"],
    quirks: ["c"],
    recommendations: [
      { name: owned, reason: "já tem" },
      { name: "Jogo Novo", reason: "combina" },
      { name: wished, reason: "está na lista" },
    ],
    wishlistPicks: [
      { name: wished, reason: "ok" },
      { name: "Jogo que não está na lista", reason: "inventado" },
    ],
    roast: "zoeira",
    soundtrack: { id: "nao-existe", reason: "x" },
  };

  it("aceita JSON dentro de cerca de markdown e aplica as regras", () => {
    const r = parseAiReading("```json\n" + JSON.stringify(base) + "\n```", dossier);
    expect(r.recommendations.map((x) => x.name)).not.toContain(owned);
    expect(r.recommendations.find((x) => x.name === wished)?.inWishlist).toBe(true);
    expect(r.wishlistPicks.map((x) => x.name)).toEqual([wished]);
    expect(r.soundtrack).toBeNull();
  });

  it("recusa resposta quebrada ou incompleta", () => {
    expect(() => parseAiReading("desculpe, não consigo", dossier)).toThrow();
    expect(() => parseAiReading('{"headline": "x"', dossier)).toThrow();
    expect(() => parseAiReading(JSON.stringify({ ...base, headline: "" }), dossier)).toThrow();
  });

  it("hash do prompt é estável (é a chave do cache das leituras)", () => {
    expect(aiInputHash("perfil gamer")).toBe(aiInputHash("perfil gamer"));
    expect(aiInputHash("perfil gamer")).not.toBe(aiInputHash("perfil gamer!"));
    expect(aiInputHash("")).toBe("811c9dc5");
  });
});
