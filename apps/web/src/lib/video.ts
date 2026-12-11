// Gerador do vídeo do dossiê: vertical 9:16 (Reels/TikTok/Status) ou quadrado 1:1 (feed).
// Tudo roda no navegador: as cenas são desenhadas num <canvas> e gravadas com MediaRecorder.
// Sem servidor e sem custo.
import { formatHours, PILLARS, type AiReading, type Dossier } from "@app/core/steam";

export const VIDEO_W = 1080;
export const VIDEO_H = 1920;
export const VIDEO_FPS = 30;

export type VideoFormat = "vertical" | "square";
export const VIDEO_FORMATS: Record<VideoFormat, { w: number; h: number; label: string; hint: string }> = {
  vertical: { w: 1080, h: 1920, label: "Vertical 9:16", hint: "Reels, TikTok, Status" },
  square: { w: 1080, h: 1080, label: "Quadrado 1:1", hint: "Feed do Instagram, X, Facebook" },
};

const C = {
  bg: "#12171f",
  panel: "#1b2838",
  line: "#2a475e",
  accent: "#66c0f4",
  accent2: "#1a9fff",
  gold: "#f59e0b",
  ink: "#c7d5e0",
  mute: "#8f98a0",
  white: "#ffffff",
};
const F = {
  display: '"Space Grotesk Variable", "Inter Variable", system-ui, sans-serif',
  sans: '"Inter Variable", system-ui, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, monospace',
};

// ---------------------------------------------------------------------------
// Dados do vídeo

export interface VideoData {
  name: string;
  since: string | null;
  avatar: string | null;
  banner: string | null;
  stats: { label: string; value: number; suffix?: string; gold?: boolean }[];
  top: { name: string; hours: string; share: number; image: string | null; color: string }[];
  pillars: { name: string; share: number; color: string }[];
  archetype: { title: string; traits: string[] };
  ai: { name: string; headline: string } | null;
  /** Endereço do site mostrado no final (sem https://). */
  host: string;
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "profilegamer.vercel.app";
  }
}

/** Imagens vão pelo nosso /api/img para o canvas poder ser gravado (CORS). */
export const proxied = (url: string | null) =>
  url && /^https?:\/\//.test(url) ? `/api/img?u=${encodeURIComponent(url)}` : url;

export function buildVideoData(
  dossier: Dossier,
  opts: { shareUrl: string; banner: string | null; ai: AiReading | null; findImage: (name: string) => string | null },
): VideoData {
  const { profile: p, metrics: m, archetype: a } = dossier;
  const year = p.createdAt ? new Date(p.createdAt * 1000).getFullYear() : p.memberSince?.match(/\d{4}/)?.[0];
  const topMax = m.top7[0]?.minutes || 1;
  return {
    name: p.personaName,
    since: year ? `Na Steam desde ${year}` : null,
    avatar: proxied(p.avatarUrl),
    banner: proxied(opts.banner),
    stats: [
      { label: "jogos na biblioteca", value: m.totalGames },
      { label: "horas jogadas", value: Math.round(m.totalMinutes / 60), suffix: "h" },
      { label: "jogos platinados", value: m.perfectGames.length, gold: true },
      { label: "na wishlist", value: m.wishlistCount },
    ],
    top: m.top7.slice(0, 3).map((g) => ({
      name: g.name,
      hours: formatHours(g.minutes),
      share: g.minutes / topMax,
      image: proxied(opts.findImage(g.name)),
      color: C.accent,
    })),
    pillars: dossier.playedPillars
      .filter((x) => x.share > 0 && x.id !== "other")
      .slice(0, 5)
      .map((x) => ({ name: PILLARS[x.id]?.short ?? x.name, share: x.share, color: x.color })),
    archetype: { title: a.title, traits: a.traits.slice(0, 3) },
    ai: opts.ai ? { name: opts.ai.profileType.name, headline: opts.ai.headline } : null,
    host: hostOf(opts.shareUrl),
  };
}

export async function loadImages(urls: (string | null)[]): Promise<Map<string, HTMLImageElement>> {
  const out = new Map<string, HTMLImageElement>();
  await Promise.all(
    [...new Set(urls.filter((u): u is string => !!u))].map(
      (u) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            out.set(u, img);
            resolve();
          };
          img.onerror = () => resolve(); // sem a imagem, a cena usa um bloco de cor
          img.src = u;
          setTimeout(resolve, 8000);
        }),
    ),
  );
  return out;
}

// ---------------------------------------------------------------------------
// Linha do tempo

type Scene = { id: string; start: number; end: number };

export function timeline(d: VideoData): { scenes: Scene[]; duration: number } {
  const plan: [string, number][] = [
    ["intro", 3],
    ["stats", 3.8],
    ...(d.top.length ? ([["top", 4.2]] as [string, number][]) : []),
    ...(d.pillars.length ? ([["pillars", 3.6]] as [string, number][]) : []),
    ["type", 4],
    ["outro", 3],
  ];
  let t = 0;
  const scenes = plan.map(([id, len]) => {
    const s = { id, start: t, end: t + len };
    t += len;
    return s;
  });
  return { scenes, duration: t };
}

// ---------------------------------------------------------------------------
// Utilitários de desenho

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x: number) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** Progresso 0..1 de uma animação que começa em `at` e dura `dur` (segundos, dentro da cena). */
const p = (t: number, at: number, dur: number) => easeOut((t - at) / dur);

function font(ctx: CanvasRenderingContext2D, size: number, weight: number, family: string) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    let last = cut[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
    cut[maxLines - 1] = `${last.trimEnd()}…`;
    return cut;
  }
  return lines;
}

/** Reduz a fonte até o texto caber em `maxWidth` (para nomes longos). */
function fitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, weight: number, family: string, min = 40) {
  let s = size;
  font(ctx, s, weight, family);
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 4;
    font(ctx, s, weight, family);
  }
  return s;
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Desenha a imagem cobrindo o retângulo (como object-fit: cover). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1) {
  const s = Math.max(w / img.width, h / img.height) * zoom;
  const iw = img.width * s;
  const ih = img.height * s;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function grad(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// ---------------------------------------------------------------------------
// Renderizador

export function createRenderer(d: VideoData, images: Map<string, HTMLImageElement>, format: VideoFormat = "vertical") {
  const { scenes, duration } = timeline(d);
  const img = (u: string | null) => (u ? (images.get(u) ?? null) : null);
  const banner = img(d.banner);
  const avatar = img(d.avatar);
  const W = VIDEO_FORMATS[format].w;
  const H = VIDEO_FORMATS[format].h;
  const PAD = 90;
  // No quadrado as cenas ficam mais compactas: `sq(vertical, quadrado)` escolhe a medida.
  const isSq = format === "square";
  const sq = (v: number, s: number) => (isSq ? s : v);
  const KICK = sq(330, 230);

  function background(ctx: CanvasRenderingContext2D, t: number) {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);
    if (banner) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      // Movimento lento de câmera (Ken Burns) ao longo de todo o vídeo.
      const k = t / duration;
      ctx.translate(-60 * k, 0);
      cover(ctx, banner, 0, 0, W + 60, H, 1.08 + 0.12 * k);
      ctx.restore();
    }
    ctx.fillStyle = grad(ctx, 0, 0, 0, H, [
      [0, "rgba(18,23,31,0.55)"],
      [0.45, "rgba(18,23,31,0.82)"],
      [1, "rgba(18,23,31,0.97)"],
    ]);
    ctx.fillRect(0, 0, W, H);
    // Brilho azul no topo
    const r = ctx.createRadialGradient(W * 0.75, 0, 0, W * 0.75, 0, W * 1.1);
    r.addColorStop(0, "rgba(26,159,255,0.28)");
    r.addColorStop(1, "rgba(26,159,255,0)");
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
    // Grade sutil + linha de varredura
    ctx.strokeStyle = "rgba(102,192,244,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }
    const scanY = ((t * 260) % (H + 200)) - 100;
    ctx.fillStyle = grad(ctx, 0, scanY - 100, 0, scanY + 100, [
      [0, "rgba(102,192,244,0)"],
      [0.5, "rgba(102,192,244,0.07)"],
      [1, "rgba(102,192,244,0)"],
    ]);
    ctx.fillRect(0, scanY - 100, W, 200);
  }

  /** Barrinhas de progresso no topo, como nos stories. */
  function chrome(ctx: CanvasRenderingContext2D, t: number) {
    const gap = 10;
    const top = 70;
    const w = (W - PAD * 2 - gap * (scenes.length - 1)) / scenes.length;
    scenes.forEach((s, i) => {
      const x = PAD + i * (w + gap);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      roundRect(ctx, x, top, w, 6, 3);
      ctx.fill();
      const prog = clamp((t - s.start) / (s.end - s.start));
      if (prog > 0) {
        ctx.fillStyle = C.white;
        roundRect(ctx, x, top, Math.max(6, w * prog), 6, 3);
        ctx.fill();
      }
    });
    // Marca
    font(ctx, 30, 700, F.mono);
    ctx.fillStyle = C.accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("PROFILE GAMER", PAD, 140);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(199,213,224,0.6)";
    ctx.fillText("DOSSIÊ STEAM", W - PAD, 140);
    ctx.textAlign = "left";
  }

  function kicker(ctx: CanvasRenderingContext2D, text: string, y: number, a: number) {
    ctx.globalAlpha = a;
    font(ctx, 30, 600, F.mono);
    ctx.fillStyle = C.accent;
    ctx.fillText(text.split("").join(String.fromCharCode(8202)), PAD, y);
    ctx.fillStyle = C.accent;
    ctx.fillRect(PAD, y + 22, 80 * a, 4);
    ctx.globalAlpha = 1;
  }

  // --- Cenas ---------------------------------------------------------------

  function intro(ctx: CanvasRenderingContext2D, t: number) {
    const a = p(t, 0, 0.6);
    const size = sq(420, 320);
    const cx = W / 2;
    const cy = sq(700, 430);
    const s = 0.85 + 0.15 * easeOut(t / 0.9);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    // Moldura em gradiente com brilho
    ctx.shadowColor = "rgba(102,192,244,0.7)";
    ctx.shadowBlur = 80;
    ctx.fillStyle = grad(ctx, -size / 2, -size / 2, size / 2, size / 2, [
      [0, C.accent],
      [0.55, C.accent2],
      [1, C.gold],
    ]);
    roundRect(ctx, -size / 2 - 10, -size / 2 - 10, size + 20, size + 20, 60);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.save();
    roundRect(ctx, -size / 2, -size / 2, size, size, 52);
    ctx.clip();
    if (avatar) cover(ctx, avatar, -size / 2, -size / 2, size, size);
    else {
      ctx.fillStyle = C.panel;
      ctx.fillRect(-size / 2, -size / 2, size, size);
      font(ctx, 220, 700, F.display);
      ctx.fillStyle = C.accent;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(d.name.slice(0, 1).toUpperCase(), 0, 10);
    }
    ctx.restore();
    ctx.restore();

    const b = p(t, 0.5, 0.7);
    ctx.globalAlpha = b;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    font(ctx, 34, 600, F.mono);
    ctx.fillStyle = C.accent;
    const ty = sq(1060, 700);
    ctx.fillText("DOSSIÊ GAMER DE", W / 2, ty + 30 * (1 - b));
    const size2 = fitFont(ctx, d.name, W - PAD * 2, sq(128, 110), 700, F.display, 56);
    ctx.fillStyle = C.white;
    ctx.fillText(d.name, W / 2, ty + size2 + 20 + 30 * (1 - b));
    if (d.since) {
      ctx.globalAlpha = p(t, 1.0, 0.6);
      font(ctx, 40, 500, F.sans);
      ctx.fillStyle = C.ink;
      ctx.fillText(d.since, W / 2, ty + size2 + sq(110, 95));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }

  function stats(ctx: CanvasRenderingContext2D, t: number) {
    kicker(ctx, "OS NÚMEROS", KICK, p(t, 0, 0.4));
    // Vertical: uma coluna. Quadrado: grade 2×2.
    const rowH = sq(300, 340);
    const colW = isSq ? (W - PAD * 2) / 2 : W - PAD * 2;
    d.stats.forEach((st, i) => {
      const at = 0.25 + i * 0.35;
      const a = p(t, at, 0.5);
      const col = isSq ? i % 2 : 0;
      const row = isSq ? Math.floor(i / 2) : i;
      const y = sq(470, 340) + row * rowH;
      ctx.globalAlpha = a;
      const x = PAD + col * colW - 60 * (1 - a);
      const count = Math.round(st.value * easeOut((t - at) / 1.2));
      const txt = `${count.toLocaleString("pt-BR")}${st.suffix ?? ""}`;
      const full = `${st.value.toLocaleString("pt-BR")}${st.suffix ?? ""}`;
      // Mede pelo valor final, para a fonte não pular durante a contagem.
      fitFont(ctx, full, colW - 30, sq(170, 140), 700, F.display, 80);
      ctx.fillStyle = st.gold ? C.gold : C.white;
      ctx.textBaseline = "top";
      ctx.fillText(txt, x, y);
      font(ctx, sq(42, 38), 500, F.sans);
      ctx.fillStyle = C.ink;
      ctx.fillText(ellipsize(ctx, st.label, colW - 36), x + 6, y + sq(185, 160));
      ctx.fillStyle = "rgba(102,192,244,0.18)";
      ctx.fillRect(PAD + col * colW, y + rowH - 40, (colW - (isSq ? 30 : 0)) * a, 2);
      ctx.textBaseline = "alphabetic";
    });
    ctx.globalAlpha = 1;
  }

  function top(ctx: CanvasRenderingContext2D, t: number) {
    kicker(ctx, "MAIS JOGADOS", KICK, p(t, 0, 0.4));
    const cardW = W - PAD * 2;
    const cardH = sq(400, 230);
    d.top.forEach((g, i) => {
      const at = 0.3 + i * 0.45;
      const a = p(t, at, 0.6);
      const y = sq(420, 290) + i * (cardH + sq(60, 30));
      const x = PAD + 120 * (1 - a);
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, x, y, cardW, cardH, 28);
      ctx.clip();
      const im = img(g.image);
      if (im) cover(ctx, im, x, y, cardW, cardH, 1.05 + 0.05 * clamp((t - at) / 4));
      else {
        ctx.fillStyle = C.panel;
        ctx.fillRect(x, y, cardW, cardH);
      }
      ctx.fillStyle = grad(ctx, 0, y + cardH * 0.35, 0, y + cardH, [
        [0, "rgba(18,23,31,0)"],
        [1, "rgba(18,23,31,0.95)"],
      ]);
      ctx.fillRect(x, y, cardW, cardH);
      // Posição
      font(ctx, sq(46, 40), 700, F.mono);
      ctx.fillStyle = i === 0 ? C.gold : C.white;
      ctx.fillText(`#${i + 1}`, x + 36, y + sq(76, 62));
      // Nome e horas
      font(ctx, sq(54, 48), 700, F.display);
      ctx.fillStyle = C.white;
      ctx.fillText(ellipsize(ctx, g.name, cardW - 72 - 230), x + 36, y + cardH - sq(52, 40));
      font(ctx, sq(54, 48), 700, F.mono);
      ctx.fillStyle = C.accent;
      ctx.textAlign = "right";
      ctx.fillText(g.hours, x + cardW - 36, y + cardH - sq(52, 40));
      ctx.textAlign = "left";
      // Barra proporcional às horas
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(x, y + cardH - 12, cardW, 12);
      ctx.fillStyle = grad(ctx, x, 0, x + cardW, 0, [
        [0, C.accent],
        [1, C.accent2],
      ]);
      ctx.fillRect(x, y + cardH - 12, cardW * g.share * p(t, at + 0.3, 0.9), 12);
      ctx.restore();
    });
  }

  function pillars(ctx: CanvasRenderingContext2D, t: number) {
    kicker(ctx, "ONDE AS HORAS VÃO", KICK, p(t, 0, 0.4));
    const max = Math.max(...d.pillars.map((x) => x.share), 0.01);
    const rowH = sq(230, 150);
    d.pillars.forEach((pl, i) => {
      const at = 0.25 + i * 0.25;
      const a = p(t, at, 0.5);
      const y = sq(480, 370) + i * rowH;
      ctx.globalAlpha = a;
      font(ctx, sq(52, 46), 600, F.display);
      ctx.fillStyle = C.white;
      ctx.fillText(ellipsize(ctx, pl.name, W - PAD * 2 - 220), PAD, y);
      font(ctx, sq(52, 46), 700, F.mono);
      ctx.fillStyle = pl.color;
      ctx.textAlign = "right";
      ctx.fillText(`${Math.round(pl.share * 100 * easeOut((t - at) / 0.9))}%`, W - PAD, y);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      roundRect(ctx, PAD, y + 36, W - PAD * 2, 44, 22);
      ctx.fill();
      const bw = Math.max(44, (W - PAD * 2) * (pl.share / max) * easeInOut((t - at) / 1.1));
      ctx.fillStyle = pl.color;
      ctx.shadowColor = pl.color;
      ctx.shadowBlur = 30;
      roundRect(ctx, PAD, y + 36, bw, 44, 22);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    ctx.globalAlpha = 1;
  }

  function type(ctx: CanvasRenderingContext2D, t: number) {
    const title = d.ai?.name ?? d.archetype.title;
    kicker(ctx, d.ai ? "TIPO DE GAMER (IA)" : "ARQUÉTIPO", sq(560, KICK), p(t, 0, 0.4));
    const a = p(t, 0.3, 0.7);
    ctx.globalAlpha = a;
    font(ctx, sq(120, 96), 700, F.display);
    const lines = wrap(ctx, title, W - PAD * 2, isSq ? (d.ai ? 2 : 3) : d.ai ? 3 : 4);
    const lh = sq(128, 104);
    const y0 = sq(720, 370);
    ctx.fillStyle = grad(ctx, PAD, 0, W - PAD, 0, [
      [0, C.white],
      [1, C.accent],
    ]);
    lines.forEach((l, i) => ctx.fillText(l, PAD + 40 * (1 - a), y0 + i * lh));
    let y = y0 + lines.length * lh + sq(40, 20);
    if (d.ai?.headline) {
      ctx.globalAlpha = p(t, 1.0, 0.6);
      font(ctx, sq(46, 40), 500, F.sans);
      ctx.fillStyle = C.ink;
      for (const l of wrap(ctx, `“${d.ai.headline}”`, W - PAD * 2, isSq ? 3 : 4)) {
        ctx.fillText(l, PAD, y);
        y += sq(62, 54);
      }
      y += sq(30, 20);
    }
    // No quadrado, só os traços que cabem antes da borda de baixo.
    const traits = isSq ? d.archetype.traits.filter((_, i) => y + i * 100 + 76 <= H - 60) : d.archetype.traits;
    traits.forEach((tr, i) => {
      const b = p(t, 1.4 + i * 0.25, 0.5);
      ctx.globalAlpha = b;
      font(ctx, 40, 600, F.sans);
      const w = Math.min(ctx.measureText(tr).width + 64, W - PAD * 2);
      ctx.fillStyle = "rgba(102,192,244,0.12)";
      ctx.strokeStyle = "rgba(102,192,244,0.5)";
      ctx.lineWidth = 2;
      roundRect(ctx, PAD, y, w, 76, 38);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = C.accent;
      ctx.fillText(ellipsize(ctx, tr, w - 64), PAD + 32, y + 52);
      y += 100;
    });
    ctx.globalAlpha = 1;
  }

  function outro(ctx: CanvasRenderingContext2D, t: number) {
    const a = p(t, 0, 0.6);
    ctx.globalAlpha = a;
    ctx.textAlign = "center";
    font(ctx, 110, 700, F.display);
    ctx.fillStyle = C.white;
    const dy = sq(0, -320);
    ctx.fillText("E você,", W / 2, 820 + dy);
    ctx.fillStyle = grad(ctx, W * 0.2, 0, W * 0.8, 0, [
      [0, C.accent],
      [1, C.accent2],
    ]);
    ctx.fillText("que gamer é?", W / 2, 950 + dy);
    const b = p(t, 0.6, 0.6);
    ctx.globalAlpha = b;
    font(ctx, 42, 500, F.sans);
    ctx.fillStyle = C.ink;
    ctx.fillText("Cole seu perfil da Steam e descubra em", W / 2, 1110 + dy);
    const pulse = 1 + 0.03 * Math.sin(t * 6);
    font(ctx, 46, 700, F.mono);
    const label = d.host;
    const w = ctx.measureText(label).width + 90;
    ctx.save();
    ctx.translate(W / 2, 1220 + dy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = C.accent;
    ctx.shadowColor = "rgba(102,192,244,0.8)";
    ctx.shadowBlur = 50;
    roundRect(ctx, -w / 2, -52, w, 104, 52);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.bg;
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 2);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }

  const draw: Record<string, (ctx: CanvasRenderingContext2D, t: number) => void> = { intro, stats, top, pillars, type, outro };

  return {
    duration,
    render(ctx: CanvasRenderingContext2D, t: number) {
      ctx.save();
      background(ctx, t);
      const s = scenes.find((x) => t >= x.start && t < x.end) ?? scenes[scenes.length - 1];
      const local = t - s.start;
      const len = s.end - s.start;
      // Entrada/saída da cena: some e sobe um pouco no final.
      const out = s.id === "outro" ? 0 : clamp((local - (len - 0.35)) / 0.35);
      ctx.save();
      ctx.globalAlpha = 1 - out;
      ctx.translate(0, -40 * easeInOut(out));
      draw[s.id](ctx, local);
      ctx.restore();
      chrome(ctx, t);
      ctx.restore();
    },
  };
}

// ---------------------------------------------------------------------------
// Gravação

export function pickMimeType(withAudio = false): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const options = withAudio
    ? [
        "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
        "video/mp4;codecs=avc1,mp4a.40.2",
        // Chrome não grava AAC: H.264 + Opus em MP4 (o "video/mp4" puro sai em VP9, que o iPhone não toca).
        "video/mp4;codecs=avc1.42E01E,opus",
        "video/mp4;codecs=avc1,opus",
        "video/mp4",
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ]
    : ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  return options.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

export function canRecord(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    "captureStream" in HTMLCanvasElement.prototype &&
    pickMimeType() !== null
  );
}

/**
 * Toca a animação no canvas em tempo real e grava. `onProgress` recebe 0..1.
 * Com `audio`, a trilha entra no arquivo no volume `volume` (0..1) e também toca pelo nó
 * `monitor` (o alto-falante), que quem chama pode silenciar sem afetar o arquivo.
 * Devolve o vídeo pronto. Pode ser cancelado com o AbortSignal.
 */
export async function recordVideo(
  canvas: HTMLCanvasElement,
  renderer: ReturnType<typeof createRenderer>,
  {
    onProgress,
    signal,
    audio,
  }: { onProgress?: (p: number) => void; signal?: AbortSignal; audio?: { ctx: AudioContext; buffer: AudioBuffer; volume: number; monitor: AudioNode };
  } = {},
): Promise<Blob> {
  const ctx = canvas.getContext("2d");
  const mimeType = pickMimeType(!!audio);
  if (!ctx || !mimeType) throw new Error("Este navegador não grava vídeo.");

  renderer.render(ctx, 0);
  const stream = canvas.captureStream(VIDEO_FPS);
  let source: AudioBufferSourceNode | null = null;
  if (audio) {
    const dest = audio.ctx.createMediaStreamDestination();
    source = audio.ctx.createBufferSource();
    source.buffer = audio.buffer;
    const vol = audio.ctx.createGain();
    vol.gain.value = audio.volume;
    source.connect(vol);
    vol.connect(dest);
    vol.connect(audio.monitor);
    dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
  }
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(";")[0] }));
    rec.onerror = () => reject(new Error("A gravação falhou."));
  });

  rec.start(250);
  source?.start();
  const start = performance.now();
  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (signal?.aborted) {
        reject(new DOMException("Cancelado", "AbortError"));
        return;
      }
      const t = (performance.now() - start) / 1000;
      renderer.render(ctx, Math.min(t, renderer.duration));
      onProgress?.(Math.min(1, t / renderer.duration));
      if (t >= renderer.duration + 0.3) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).catch((e) => {
    stop();
    throw e;
  });
  stop();
  return done;

  function stop() {
    rec.stop();
    try {
      source?.stop();
    } catch {
      /* já parou */
    }
    stream.getTracks().forEach((tr) => tr.stop());
  }
}
