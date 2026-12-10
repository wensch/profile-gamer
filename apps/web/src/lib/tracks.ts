// Lista das trilhas (só dados): leve, pode ir para qualquer tela sem levar o sintetizador junto.
import type { AiSoundtrackId } from "@app/core/steam";

export type TrackId = AiSoundtrackId;

export interface TrackInfo {
  id: TrackId;
  name: string;
  mood: string;
}

export const TRACKS: TrackInfo[] = [
  { id: "acampamento", name: "Acampamento", mood: "tambores e flauta, clima de sobrevivência" },
  { id: "chefao", name: "Chefão", mood: "épico e sombrio, para quem vive morrendo para boss" },
  { id: "neon", name: "Neon", mood: "synthwave acelerado, ação e co-op" },
  { id: "jornada", name: "Jornada", mood: "aventura orquestral, histórias e RPG" },
  { id: "pixel", name: "Pixel", mood: "chiptune 8-bit, indies e roguelites" },
  { id: "pesadelo", name: "Pesadelo", mood: "tensão e batimentos, suspense" },
  { id: "terror", name: "Terror", mood: "caixinha de música amaldiçoada e violinos, horror" },
  { id: "faroeste", name: "Faroeste", mood: "assobio, violão e galope, velho oeste" },
  { id: "espacial", name: "Espacial", mood: "sintetizadores flutuando, ficção científica" },
  { id: "animada", name: "Animada", mood: "xilofone saltitante, jogos fofos e engraçados" },
  { id: "lofi", name: "Lo-fi", mood: "batida tranquila, simulação e puzzles" },
];

export const TRACK_IDS = TRACKS.map((t) => t.id);
export const isTrackId = (v: unknown): v is TrackId => typeof v === "string" && (TRACK_IDS as string[]).includes(v);
