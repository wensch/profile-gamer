import { describe, expect, it } from "vitest";
import { AI_SOUNDTRACKS } from "./ai";
import { analyzeProfile } from "./analyze";
import { buildDemoProfile } from "./demo/exemplo";
import { moodOf, pickMusic, SONGS } from "./music";
import type { Dossier, PillarId } from "./types";

const base = analyzeProfile(buildDemoProfile()).library[0];
const game = (name: string, pillar: PillarId, hours: number, recentHours = 0, tags: string[] = []): Dossier["library"][number] => ({
  ...base, name, pillar, tags, minutes: hours * 60, minutesRecent: recentHours * 60,
});

describe("sua trilha sonora", () => {
  it("todo clima tem 3 músicas, sem vídeo repetido", () => {
    const all = Object.keys(AI_SOUNDTRACKS).flatMap((m) => {
      const songs = SONGS[m as keyof typeof SONGS];
      expect(songs).toHaveLength(3);
      return songs.map((s) => s.id);
    });
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(id).toMatch(/^[\w-]{11}$/);
  });

  it("ordena os climas pelas horas somadas, não pelo jogo isolado", () => {
    const picks = pickMusic({
      library: [game("A", "souls", 100), game("B", "survival", 80), game("C", "survival", 70)],
    });
    expect(picks.map((p) => [p.mood, p.game, p.games])).toEqual([["acampamento", "B", 2], ["chefao", "A", 1]]);
  });

  it("o jogo do momento garante uma vaga, mesmo com poucas horas", () => {
    const picks = pickMusic({
      library: [
        game("A", "survival", 700), game("B", "souls", 200), game("C", "roguelite", 90),
        game("REPLACED", "narrative", 3, 2, ["Pixel Graphics", "Cyberpunk"]),
      ],
    });
    expect(picks.map((p) => p.game)).toEqual(["A", "B", "REPLACED"]);
    expect(picks[2]).toMatchObject({ mood: "neon", recent: true });
  });

  it("ignora programas e jogo só testado; sem horas não há trilha", () => {
    expect(pickMusic({ library: [game("Wallpaper", "tools", 500, 9), game("Teste", "souls", 0.5)] })).toEqual([]);
    expect(pickMusic({ library: [] })).toEqual([]);
  });

  it("jogo sem tag nem gênero conhecido não vira clima", () => {
    expect(moodOf({ tags: [], pillar: "other" })).toBeNull();
  });
});
