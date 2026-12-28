import { describe, expect, it } from "vitest";
import { buildAiPrompt } from "./ai";
import { analyzeProfile } from "./analyze";
import { buildDemoProfile } from "./demo/exemplo";

describe("resumo enviado à IA", () => {
  it("não leva apelido nem SteamID (promessa da página /privacidade)", () => {
    const raw = buildDemoProfile();
    raw.profile = { ...raw.profile, personaName: "ApelidoSecreto", steamId: "76561198000000001" };
    const prompt = buildAiPrompt(analyzeProfile(raw));
    expect(prompt).toContain("Biblioteca:");
    expect(prompt).not.toContain("ApelidoSecreto");
    expect(prompt).not.toContain("76561198000000001");
  });
});
