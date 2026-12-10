// Trilhas sonoras do vídeo, compostas por código e sintetizadas no navegador (Web Audio).
// Nada de arquivo de áudio nem música de terceiros: zero custo e sem problema de direitos autorais.
import type { AiReading, AiSoundtrackId, Dossier, PillarId } from "@app/core/steam";
import { normalizeTitle } from "@app/core/steam";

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

/** Temas que nenhum pilar cobre, pelas tags da Steam (em inglês). */
const BY_TAG: [RegExp, TrackId][] = [
  [/\bwestern\b|cowboy|wild west/i, "faroeste"],
  [/\bspace\b|sci-fi|science fiction|space sim|aliens/i, "espacial"],
  [/\bcute\b|funny|cartoon|family friendly|comedy|colorful|cozy|wholesome/i, "animada"],
  [/horror|psychological horror|survival horror/i, "terror"],
];

const BY_PILLAR: Record<PillarId, TrackId> = {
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

/** A IA escolhe quando já leu o perfil; senão vale a regra local abaixo. */
export function pickTrack(dossier: Dossier, ai: AiReading | null): { id: TrackId; reason: string; byAi: boolean } {
  const s = ai?.soundtrack;
  if (s && isTrackId(s.id)) return { id: s.id, reason: s.reason || "pelo clima do seu perfil", byAi: true };
  return { ...suggestTrack(dossier), byAi: false };
}

/** Escolhe a trilha pelo jogo mais jogado (ou o platinado com mais horas): tema pelas tags, senão o gênero. */
export function suggestTrack(dossier: Dossier): { id: TrackId; reason: string } {
  const byName = new Map(dossier.library.map((g) => [normalizeTitle(g.name), g]));
  const candidates: { name: string; label: string }[] = [
    ...(dossier.metrics.top7[0] ? [{ name: dossier.metrics.top7[0].name, label: "jogo mais jogado" }] : []),
    ...[...dossier.metrics.perfectGames]
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 1)
      .map((g) => ({ name: g.name, label: "platina com mais horas" })),
  ];
  for (const c of candidates) {
    const g = byName.get(normalizeTitle(c.name));
    if (!g) continue;
    // Só as 6 tags mais votadas: "Space" lá no fim da lista não faz o jogo ser espacial.
    const tags = g.tags.slice(0, 6).join(" | ");
    const theme = BY_TAG.find(([re]) => re.test(tags));
    if (theme) return { id: theme[1], reason: `pelo seu ${c.label}: ${c.name}` };
    if (g.pillar !== "other") return { id: BY_PILLAR[g.pillar], reason: `pelo seu ${c.label}: ${c.name}` };
  }
  return { id: BY_PILLAR[dossier.archetype.primary] ?? "neon", reason: "pelo seu arquétipo" };
}

// ---------------------------------------------------------------------------
// Sintetizador

const SR = 44100;
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class Synth {
  readonly out: GainNode;
  readonly verb: GainNode;
  readonly echo: GainNode;
  private noise: AudioBuffer;

  constructor(readonly ctx: BaseAudioContext, bpm: number) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);
    this.out = ctx.createGain();
    this.out.connect(comp);

    // Reverb: resposta ao impulso gerada (ruído que decai).
    const conv = ctx.createConvolver();
    const len = Math.floor(SR * 2.6);
    const ir = ctx.createBuffer(2, len, SR);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    conv.buffer = ir;
    this.verb = ctx.createGain();
    this.verb.gain.value = 0.32;
    this.verb.connect(conv).connect(this.out);

    // Eco em colcheia pontuada, com filtro no retorno.
    const delay = ctx.createDelay(2);
    delay.delayTime.value = (60 / bpm) * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const lp = ctx.createBiquadFilter();
    lp.frequency.value = 2400;
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.35;
    this.echo.connect(delay).connect(lp).connect(fb).connect(delay);
    lp.connect(this.out);

    this.noise = ctx.createBuffer(1, SR, SR);
    const n = this.noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  private gainEnv(t: number, peak: number, attack: number, dur: number, release: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, dur));
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur), release / 3);
    return g;
  }

  private route(node: AudioNode, { verb = 0, echo = 0 }: { verb?: number; echo?: number }) {
    node.connect(this.out);
    if (verb) {
      const s = this.ctx.createGain();
      s.gain.value = verb;
      node.connect(s).connect(this.verb);
    }
    if (echo) {
      const s = this.ctx.createGain();
      s.gain.value = echo;
      node.connect(s).connect(this.echo);
    }
  }

  /** Nota genérica: osciladores (com desafinação) → filtro → envelope. */
  tone(
    t: number,
    midi: number,
    dur: number,
    o: {
      type?: OscillatorType;
      gain?: number;
      attack?: number;
      release?: number;
      cutoff?: number;
      cutoffEnv?: number; // filtro abre e fecha (pluck)
      q?: number;
      detune?: number[];
      vibrato?: number; // cents
      verb?: number;
      echo?: number;
      pan?: number;
    } = {},
  ) {
    const { type = "sawtooth", gain = 0.1, attack = 0.01, release = 0.2, cutoff = 4000, q = 0.7, detune = [0], vibrato = 0 } = o;
    const ctx = this.ctx;
    const end = t + dur + release * 2;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = q;
    if (o.cutoffEnv) {
      filter.frequency.setValueAtTime(cutoff + o.cutoffEnv, t);
      filter.frequency.setTargetAtTime(cutoff, t, Math.max(0.03, dur / 3));
    } else filter.frequency.value = cutoff;
    const env = this.gainEnv(t, gain / Math.sqrt(detune.length), attack, dur, release);
    // Vibrato: um LFO que entra aos poucos e mexe na afinação de todos os osciladores.
    let vib: GainNode | null = null;
    if (vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 5.2;
      vib = ctx.createGain();
      vib.gain.setValueAtTime(0, t);
      vib.gain.linearRampToValueAtTime(vibrato, t + Math.min(0.4, dur));
      lfo.connect(vib);
      lfo.start(t);
      lfo.stop(end);
    }
    for (const d of detune) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = mtof(midi);
      osc.detune.value = d;
      vib?.connect(osc.detune);
      osc.connect(filter);
      osc.start(t);
      osc.stop(end);
    }
    let last: AudioNode = filter.connect(env);
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      last = last.connect(p);
    }
    this.route(last, { verb: o.verb, echo: o.echo });
  }

  chord(t: number, notes: number[], dur: number, o: Parameters<Synth["tone"]>[3] = {}) {
    notes.forEach((m, i) => this.tone(t, m, dur, { ...o, pan: ((i % 3) - 1) * 0.35 }));
  }

  private noiseHit(t: number, o: { type: BiquadFilterType; freq: number; q?: number; gain: number; decay: number; verb?: number; pan?: number }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = o.type;
    f.frequency.value = o.freq;
    f.Q.value = o.q ?? 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + o.decay);
    let last: AudioNode = src.connect(f).connect(g);
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      last = last.connect(p);
    }
    this.route(last, { verb: o.verb });
    src.start(t, Math.random() * 0.5);
    src.stop(t + o.decay + 0.05);
  }

  private sweep(t: number, from: number, to: number, time: number, gain: number, decay: number, type: OscillatorType = "sine", verb = 0) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + decay);
    this.route(osc.connect(g), { verb });
    osc.start(t);
    osc.stop(t + decay + 0.05);
  }

  kick(t: number, v = 1) {
    this.sweep(t, 160, 42, 0.11, 0.9 * v, 0.38);
  }
  snare(t: number, v = 1, verb = 0.25) {
    this.noiseHit(t, { type: "highpass", freq: 1400, gain: 0.35 * v, decay: 0.2, verb });
    this.sweep(t, 220, 160, 0.05, 0.25 * v, 0.12, "triangle");
  }
  clap(t: number, v = 1) {
    for (const d of [0, 0.012, 0.024]) this.noiseHit(t + d, { type: "bandpass", freq: 1300, q: 1.2, gain: 0.3 * v, decay: 0.12, verb: 0.3 });
  }
  hat(t: number, v = 1, open = false) {
    this.noiseHit(t, { type: "highpass", freq: 7500, gain: 0.12 * v, decay: open ? 0.22 : 0.045, pan: 0.25 });
  }
  shaker(t: number, v = 1) {
    this.noiseHit(t, { type: "bandpass", freq: 5200, q: 1.5, gain: 0.08 * v, decay: 0.07, pan: -0.3 });
  }
  tom(t: number, freq: number, v = 1) {
    this.sweep(t, freq * 1.6, freq, 0.08, 0.55 * v, 0.45, "sine", 0.2);
    this.noiseHit(t, { type: "lowpass", freq: 700, gain: 0.12 * v, decay: 0.08 });
  }
  taiko(t: number, v = 1) {
    this.sweep(t, 120, 48, 0.18, 0.75 * v, 0.9, "sine", 0.35);
    this.noiseHit(t, { type: "lowpass", freq: 500, gain: 0.25 * v, decay: 0.25, verb: 0.4 });
  }
  /** Caixa de 8 bits: ruído curto. */
  chipSnare(t: number) {
    this.noiseHit(t, { type: "highpass", freq: 2500, gain: 0.25, decay: 0.09 });
  }
  /** Bumbo de 8 bits: triângulo descendo rápido. */
  blip(t: number, v = 1) {
    this.sweep(t, 300, 50, 0.07, 0.6 * v, 0.14, "triangle");
  }
  crackle(t: number, dur: number) {
    for (let x = t; x < t + dur; x += 0.05 + Math.random() * 0.25) {
      this.noiseHit(x, { type: "highpass", freq: 3000, gain: 0.02 + Math.random() * 0.03, decay: 0.01 });
    }
  }
  /** Bloco de madeira (galope, tique-taque). */
  woodblock(t: number, v = 1) {
    this.sweep(t, 1100, 800, 0.02, 0.28 * v, 0.07, "sine");
  }
  /** Estalo de chicote. */
  whip(t: number) {
    this.sweep(t, 2400, 600, 0.06, 0.12, 0.1, "sawtooth", 0.3);
    this.noiseHit(t + 0.05, { type: "highpass", freq: 3500, gain: 0.4, decay: 0.12, verb: 0.4 });
  }
  /** Apito de desenho animado (sobe ou desce). */
  slide(t: number, from: number, to: number, time: number, gain = 0.07) {
    this.sweep(t, from, to, time, gain, time + 0.08, "sine", 0.2);
  }
  /** Ruído que cresce (transição). */
  riser(t: number, dur: number, gain = 0.12) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(6000, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
    this.route(src.connect(f).connect(g), { verb: 0.4 });
    src.start(t);
    src.stop(t + dur + 0.1);
  }
}

// ---------------------------------------------------------------------------
// Composições. Cada uma toca compasso a compasso (4 tempos).

type Comp = { bpm: number; bar: (s: Synth, i: number, t: number, beat: number) => void };

// Acordes em MIDI
const Am = [57, 60, 64];
const G = [55, 59, 62];
const F = [53, 57, 60];
const C = [48, 52, 55];
const Em = [52, 55, 59];
const Dm = [50, 53, 57];
const Bb = [46, 50, 53];
const Gm = [55, 58, 62];
const A = [57, 61, 64];
const E = [52, 56, 59];
const D = [50, 54, 57];
const up = (ch: number[], n: number) => ch.map((m) => m + n);

const COMPS: Record<TrackId, Comp> = {
  acampamento: {
    bpm: 92,
    bar(s, i, t, b) {
      const prog = [Am, Am, G, Em];
      const ch = prog[i % 4];
      s.chord(t, up(ch, -12), b * 4, { type: "triangle", gain: 0.07, attack: 0.5, release: 1.2, cutoff: 900, verb: 0.5 });
      s.tone(t, ch[0] - 24, b * 4, { type: "sine", gain: 0.22, attack: 0.05, release: 0.6 });
      // Tambores tribais
      for (const [pos, f, v] of [[0, 90, 1], [0.75, 140, 0.5], [1.5, 110, 0.7], [2, 90, 0.9], [2.75, 140, 0.5], [3.25, 170, 0.6], [3.5, 110, 0.8]] as const) {
        s.tom(t + pos * b, f, v);
      }
      for (let k = 0; k < 8; k++) s.shaker(t + k * b * 0.5, k % 2 ? 0.6 : 1);
      // Flauta pentatônica
      if (i >= 1) {
        const phrases = [
          [[0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 69, 1.5]],
          [[0, 72, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2, 79, 1], [3, 76, 1]],
          [[0, 74, 1.5], [1.5, 72, 0.5], [2, 71, 1], [3, 67, 1]],
          [[0, 69, 2], [2.5, 72, 0.5], [3, 69, 1]],
        ];
        for (const [pos, m, d] of phrases[i % 4]) s.tone(t + pos * b, m, d * b * 0.95, { type: "triangle", gain: 0.11, attack: 0.06, release: 0.3, vibrato: 14, verb: 0.45, echo: 0.25 });
      }
    },
  },
  chefao: {
    bpm: 76,
    bar(s, i, t, b) {
      const prog = [Dm, Bb, Gm, A];
      const ch = prog[i % 4];
      // Cordas graves e coro
      s.chord(t, up(ch, -12), b * 4, { type: "sawtooth", gain: 0.06, attack: 0.4, release: 1, cutoff: 700, detune: [-9, 9], verb: 0.5 });
      s.chord(t, up(ch, 12), b * 4, { type: "triangle", gain: 0.035, attack: 1, release: 1.5, cutoff: 2500, vibrato: 18, verb: 0.8 });
      s.tone(t, ch[0] - 24, b * 4, { type: "sawtooth", gain: 0.12, attack: 0.05, cutoff: 260, release: 0.8 });
      // Metais no tempo 1
      s.chord(t, ch, b * 0.9, { type: "sawtooth", gain: 0.09, attack: 0.03, cutoff: 900, cutoffEnv: 2200, detune: [-6, 6], release: 0.4, verb: 0.4 });
      // Taikos
      s.taiko(t);
      s.taiko(t + 2 * b, 0.8);
      if (i % 4 === 3) for (const p of [3, 3.25, 3.5, 3.75]) s.taiko(t + p * b, 0.5 + (p - 3));
      else s.taiko(t + 3.5 * b, 0.5);
      // Sino com o motivo
      if (i % 2 === 1) for (const [p, m] of [[0, 74], [0.5, 77], [1, 81], [2, 79]] as const) s.tone(t + p * b, m, b * 1.5, { type: "sine", gain: 0.08, attack: 0.005, release: 1.2, verb: 0.6 });
    },
  },
  neon: {
    bpm: 108,
    bar(s, i, t, b) {
      const prog = [Am, F, C, G];
      const ch = prog[i % 4];
      s.chord(t, ch, b * 4, { type: "sawtooth", gain: 0.05, attack: 0.15, release: 0.6, cutoff: 1500, detune: [-12, 12], verb: 0.45 });
      for (let k = 0; k < 8; k++) s.tone(t + k * b * 0.5, ch[0] - 24 + (k % 2 ? 12 : 0), b * 0.4, { type: "sawtooth", gain: 0.12, cutoff: 500, cutoffEnv: 900, release: 0.08 });
      const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24];
      for (let k = 0; k < 16; k++) s.tone(t + k * b * 0.25, arp[k % 4], b * 0.2, { type: "square", gain: 0.035, cutoff: 1800, cutoffEnv: 2500, release: 0.08, echo: 0.5 });
      s.kick(t);
      s.kick(t + 2 * b);
      if (i > 0) s.kick(t + 2.75 * b, 0.6);
      s.snare(t + b, 1, 0.5);
      s.snare(t + 3 * b, 1, 0.5);
      for (let k = 0; k < 8; k++) s.hat(t + k * b * 0.5, k % 2 ? 1 : 0.5);
      if (i % 4 === 3) s.riser(t + 2 * b, 2 * b);
    },
  },
  jornada: {
    bpm: 96,
    bar(s, i, t, b) {
      const prog = [C, G, Am, F];
      const ch = prog[i % 4];
      s.chord(t, ch, b * 4, { type: "sawtooth", gain: 0.045, attack: 0.5, release: 1, cutoff: 1400, detune: [-8, 8], verb: 0.6 });
      s.tone(t, ch[0] - 12, b * 4, { type: "triangle", gain: 0.2, attack: 0.05, release: 0.6 });
      // Arpejo de sinos
      const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[2]];
      for (let k = 0; k < 8; k++) s.tone(t + k * b * 0.5, arp[k], b * 0.6, { type: "sine", gain: 0.055, attack: 0.005, release: 0.6, verb: 0.4, echo: 0.2 });
      // Tímpanos
      s.tom(t, 70, 0.9);
      if (i % 2) s.tom(t + 3.5 * b, 80, 0.6);
      // Melodia heroica
      if (i >= 2) {
        const mel = [
          [[0, 72, 1.5], [1.5, 74, 0.5], [2, 76, 2]],
          [[0, 74, 1], [1, 71, 1], [2, 67, 2]],
          [[0, 69, 1.5], [1.5, 71, 0.5], [2, 72, 1], [3, 76, 1]],
          [[0, 77, 2], [2, 76, 1], [3, 74, 1]],
        ][i % 4];
        for (const [p, m, d] of mel) s.tone(t + p * b, m, d * b * 0.95, { type: "sawtooth", gain: 0.06, attack: 0.08, cutoff: 2200, vibrato: 10, detune: [-5, 5], release: 0.4, verb: 0.5 });
      }
    },
  },
  pixel: {
    bpm: 140,
    bar(s, i, t, b) {
      const prog = [C, Am, F, G];
      const ch = prog[i % 4];
      // Baixo de triângulo alternando tônica e quinta
      for (let k = 0; k < 8; k++) s.tone(t + k * b * 0.5, ch[0] - 12 + (k % 2 ? 7 : 0), b * 0.4, { type: "triangle", gain: 0.2, release: 0.03 });
      // Arpejo rápido
      for (let k = 0; k < 16; k++) s.tone(t + k * b * 0.25, ch[k % 3] + 12, b * 0.2, { type: "square", gain: 0.025, cutoff: 6000, release: 0.02 });
      // Melodia
      const mel = [
        [[0, 76, 0.5], [0.5, 79, 0.5], [1, 84, 1], [2, 83, 0.5], [2.5, 79, 0.5], [3, 76, 1]],
        [[0, 76, 0.5], [0.5, 72, 0.5], [1, 69, 1], [2, 72, 0.5], [2.5, 76, 0.5], [3, 81, 1]],
        [[0, 77, 1], [1, 81, 0.5], [1.5, 77, 0.5], [2, 72, 1], [3, 77, 1]],
        [[0, 79, 0.5], [0.5, 79, 0.5], [1, 83, 0.5], [1.5, 86, 0.5], [2, 84, 2]],
      ][i % 4];
      if (i >= 1) for (const [p, m, d] of mel) s.tone(t + p * b, m, d * b * 0.85, { type: "square", gain: 0.05, cutoff: 5000, release: 0.03, echo: 0.15 });
      s.blip(t);
      s.blip(t + 2 * b);
      s.blip(t + 2.5 * b, 0.6);
      for (const p of [1, 3]) s.chipSnare(t + p * b);
      for (let k = 0; k < 8; k++) s.hat(t + k * b * 0.5, 0.6);
    },
  },
  pesadelo: {
    bpm: 64,
    bar(s, i, t, b) {
      // Drone dissonante
      s.tone(t, 36, b * 4, { type: "sawtooth", gain: 0.12, attack: 1.2, release: 2, cutoff: 220, detune: [-15, 0, 15], verb: 0.4 });
      s.tone(t, 49, b * 4, { type: "sine", gain: 0.05, attack: 1.5, release: 2, verb: 0.6 });
      s.tone(t, 96 + (i % 2), b * 4, { type: "sine", gain: 0.012, attack: 2, release: 2, vibrato: 30, verb: 0.9 });
      // Batimento cardíaco
      for (const p of [0, 2]) {
        s.kick(t + p * b, 0.9);
        s.kick(t + (p + 0.3) * b, 0.6);
      }
      // Golpes metálicos esparsos
      if (i % 2 === 1) s.chord(t + 1.5 * b, [85, 86, 91], b * 2, { type: "sine", gain: 0.04, attack: 0.005, release: 2.5, verb: 0.9 });
      if (i % 4 === 3) s.riser(t + b, 3 * b, 0.1);
    },
  },
  terror: {
    bpm: 70,
    bar(s, i, t, b) {
      // Drone grave com trítono
      s.tone(t, 33, b * 4, { type: "sawtooth", gain: 0.11, attack: 1, release: 2, cutoff: 200, detune: [-10, 10], verb: 0.4 });
      s.tone(t, 39, b * 4, { type: "triangle", gain: 0.04, attack: 2, release: 2, cutoff: 600, verb: 0.6 });
      // Caixinha de música desafinada
      const box = [
        [[0, 81], [0.5, 84], [1, 88], [1.5, 87], [2, 84], [3, 81]],
        [[0, 80], [0.5, 83], [1, 86], [2, 83], [2.5, 80], [3, 77]],
        [[0, 81], [0.5, 84], [1, 88], [1.5, 89], [2, 88], [3, 84]],
        [[0, 83], [1, 80], [2, 77], [2.5, 76], [3, 75]],
      ][i % 4];
      for (const [p, m] of box) s.tone(t + p * b, m, b * 0.4, { type: "sine", gain: 0.07, attack: 0.003, release: 0.9, detune: [0, 28], verb: 0.8, echo: 0.45 });
      // Violinos em staccato e batimento acelerando
      if (i % 2 === 1) for (const p of [3, 3.25, 3.5, 3.75]) s.chord(t + p * b, [57, 58, 63], b * 0.15, { type: "sawtooth", gain: 0.05, attack: 0.005, release: 0.08, cutoff: 2400, detune: [-8, 8], verb: 0.5 });
      const beats = i % 4 >= 2 ? [0, 1, 2, 3] : [0, 2];
      for (const p of beats) {
        s.kick(t + p * b, 0.8);
        s.kick(t + (p + 0.28) * b, 0.5);
      }
      // Guincho no fim da frase
      if (i % 4 === 3) {
        s.tone(t + 2 * b, 94, b * 2, { type: "sawtooth", gain: 0.018, attack: 0.6, release: 0.5, cutoff: 5000, vibrato: 90, verb: 0.9 });
        s.riser(t + b, 3 * b, 0.12);
      }
    },
  },
  faroeste: {
    bpm: 104,
    bar(s, i, t, b) {
      const prog = [Am, Dm, E, Am];
      const ch = prog[i % 4];
      // Baixo alternado (tônica e quinta) e violão nos contratempos
      for (let k = 0; k < 4; k++) s.tone(t + k * b, ch[0] - 24 + (k % 2 ? 7 : 0), b * 0.5, { type: "triangle", gain: 0.2, release: 0.1 });
      for (const p of [0.5, 1.5, 2.5, 3.5]) s.chord(t + p * b, ch, b * 0.3, { type: "triangle", gain: 0.05, attack: 0.004, cutoff: 1200, cutoffEnv: 3000, release: 0.15, verb: 0.25 });
      // Galope de cavalo
      for (let k = 0; k < 4; k++) {
        s.woodblock(t + k * b, 1);
        s.woodblock(t + (k + 0.25) * b, 0.5);
        s.woodblock(t + (k + 0.5) * b, 0.7);
      }
      // Assobio
      if (i >= 1) {
        const mel = [
          [[0, 76, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 76, 1]],
          [[0, 74, 1], [1, 77, 1], [2, 76, 2]],
          [[0, 80, 1.5], [1.5, 79, 0.5], [2, 76, 1], [3, 71, 1]],
          [[0, 81, 3], [3, 76, 1]],
        ][i % 4];
        for (const [p, m, d] of mel) s.tone(t + p * b, m, d * b * 0.95, { type: "sine", gain: 0.1, attack: 0.05, release: 0.3, vibrato: 22, verb: 0.55, echo: 0.4 });
      }
      if (i % 4 === 0) s.tone(t, 93, b * 2, { type: "sine", gain: 0.03, attack: 0.002, release: 1.5, verb: 0.8 });
      if (i % 4 === 3) s.whip(t + 3 * b);
    },
  },
  espacial: {
    bpm: 84,
    bar(s, i, t, b) {
      const prog = [Em, C, G, D];
      const ch = prog[i % 4];
      // Pad largo e baixo profundo
      s.chord(t, [...ch, ch[0] + 14], b * 4, { type: "sawtooth", gain: 0.035, attack: 1.4, release: 2, cutoff: 1100, detune: [-14, 14], verb: 0.85 });
      s.tone(t, ch[0] - 24, b * 4, { type: "sine", gain: 0.2, attack: 0.3, release: 1 });
      // Arpejo cristalino com eco
      const arp = [ch[0] + 24, ch[1] + 24, ch[2] + 24, ch[0] + 36];
      for (let k = 0; k < 16; k++) s.tone(t + k * b * 0.25, arp[k % 4], b * 0.2, { type: "sine", gain: 0.03, attack: 0.004, release: 0.25, echo: 0.6, pan: k % 2 ? 0.5 : -0.5 });
      // Estrelas cintilando
      for (let k = 0; k < 3; k++) {
        const m = [88, 91, 93, 95, 98][(i * 3 + k) % 5];
        s.tone(t + (k * 1.3 + 0.4) * b, m, b * 0.3, { type: "sine", gain: 0.02, attack: 0.002, release: 1.2, verb: 0.9 });
      }
      s.kick(t, 0.6);
      s.kick(t + 2.5 * b, 0.45);
      for (let k = 0; k < 8; k++) s.shaker(t + k * b * 0.5, 0.6);
      if (i >= 2) {
        const lead = [[0, 83, 3]], lead2 = [[0, 81, 2], [2, 79, 2]];
        for (const [p, m, d] of i % 2 ? lead2 : lead) s.tone(t + p * b, m, d * b, { type: "square", gain: 0.03, attack: 0.3, cutoff: 1600, vibrato: 14, release: 0.8, echo: 0.4, verb: 0.6 });
      }
      if (i % 4 === 3) s.riser(t + 2 * b, 2 * b, 0.08);
    },
  },
  animada: {
    bpm: 132,
    bar(s, i, t, b) {
      const prog = [C, F, G, C];
      const ch = prog[i % 4];
      // "Um-pá": baixo nos tempos 1 e 3, acorde curtinho no 2 e 4
      for (const p of [0, 2]) s.tone(t + p * b, ch[0] - 24 + (p ? 7 : 0), b * 0.5, { type: "triangle", gain: 0.22, release: 0.05 });
      for (const p of [1, 3]) s.chord(t + p * b, up(ch, 12), b * 0.25, { type: "square", gain: 0.025, cutoff: 3000, release: 0.05 });
      // Xilofone saltitante
      const mel = [
        [[0, 72], [0.5, 76], [1, 79], [1.5, 84], [2, 79], [3, 76]],
        [[0, 77], [0.5, 81], [1, 84], [2, 81], [2.5, 77], [3, 72]],
        [[0, 79], [0.5, 83], [1, 86], [1.5, 83], [2, 79], [2.5, 74], [3, 71]],
        [[0, 72], [0.5, 76], [1, 79], [2, 84]],
      ][i % 4];
      for (const [p, m] of mel) {
        s.tone(t + p * b, m, b * 0.2, { type: "sine", gain: 0.09, attack: 0.002, release: 0.25, verb: 0.2 });
        s.tone(t + p * b, m + 24, b * 0.08, { type: "sine", gain: 0.015, attack: 0.001, release: 0.08 });
      }
      s.kick(t, 0.8);
      s.kick(t + 2 * b, 0.8);
      s.clap(t + b, 0.6);
      s.clap(t + 3 * b, 0.6);
      for (let k = 0; k < 8; k++) s.hat(t + k * b * 0.5, k % 2 ? 0.8 : 0.4);
      for (const p of [0.5, 1.5, 2.5, 3.5]) s.woodblock(t + p * b, 0.5);
      if (i % 4 === 3) s.slide(t + 2.5 * b, 500, 1600, b * 1.2);
      if (i % 4 === 1) s.slide(t + 3.5 * b, 1400, 400, b * 0.4, 0.05);
    },
  },
  lofi: {
    bpm: 78,
    bar(s, i, t, b) {
      const prog = [
        [53, 57, 60, 64],
        [52, 55, 59, 62],
        [50, 53, 57, 60],
        [48, 52, 55, 59],
      ];
      const ch = prog[i % 4];
      const sw = b * 0.08; // swing
      // "Rhodes": seno + triângulo com tremolo
      s.chord(t, ch, b * 3.8, { type: "sine", gain: 0.06, attack: 0.02, release: 0.8, vibrato: 6, verb: 0.35 });
      s.chord(t, up(ch, 12), b * 3.8, { type: "triangle", gain: 0.015, attack: 0.02, release: 0.6, cutoff: 1800 });
      s.tone(t, ch[0] - 12, b * 1.8, { type: "sine", gain: 0.22, release: 0.2 });
      s.tone(t + 2.5 * b, ch[0] - 12 + 7, b * 1.2, { type: "sine", gain: 0.18, release: 0.2 });
      s.kick(t, 0.7);
      s.kick(t + 2.5 * b, 0.6);
      s.snare(t + b, 0.55, 0.3);
      s.snare(t + 3 * b, 0.55, 0.3);
      for (let k = 0; k < 8; k++) s.hat(t + k * b * 0.5 + (k % 2 ? sw : 0), k % 2 ? 0.5 : 0.8);
      s.crackle(t, b * 4);
      if (i % 2) for (const [p, m] of [[0.5, 76], [1, 74], [2.5, 72]] as const) s.tone(t + p * b, m, b * 0.5, { type: "sine", gain: 0.05, release: 0.4, echo: 0.4, verb: 0.3 });
    },
  },
};

/** Renderiza a trilha inteira num AudioBuffer (offline: rápido e igual em toda máquina). */
export async function renderTrack(id: TrackId, seconds: number): Promise<AudioBuffer> {
  const comp = COMPS[id];
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * seconds), SR);
  const s = new Synth(ctx, comp.bpm);
  const beat = 60 / comp.bpm;
  const barLen = beat * 4;
  for (let i = 0, t = 0.05; t < seconds; i++, t += barLen) comp.bar(s, i, t, beat);
  // Entra suave e some no final.
  const fade = 1.6;
  s.out.gain.setValueAtTime(0, 0);
  s.out.gain.linearRampToValueAtTime(0.5, 0.25);
  s.out.gain.setValueAtTime(0.5, Math.max(0.3, seconds - fade));
  s.out.gain.linearRampToValueAtTime(0, seconds);
  return ctx.startRendering();
}
