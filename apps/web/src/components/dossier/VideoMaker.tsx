"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AiReading } from "@app/core/steam";
import { Sheet } from "@/components/app/Sheet";
import { useDossier } from "@/lib/art";
import { renderTrack, suggestTrack, TRACKS, type TrackId } from "@/lib/soundtrack";
import {
  buildVideoData,
  canRecord,
  createRenderer,
  loadImages,
  recordVideo,
  VIDEO_H,
  VIDEO_W,
} from "@/lib/video";

type State =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "recording"; progress: number }
  | { kind: "done"; url: string; file: File }
  | { kind: "error"; message: string }
  | { kind: "unsupported" };

/** Botão + painel que gera o vídeo vertical do dossiê no próprio navegador. */
export function VideoButton({ shareUrl, ai, className }: { shareUrl: string; ai: AiReading | null; className: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        Vídeo ▶
      </button>
      {open &&
        createPortal(
          <Sheet open onClose={close} title="Vídeo do dossiê">
            <VideoMaker shareUrl={shareUrl} ai={ai} />
          </Sheet>,
          document.body,
        )}
    </>
  );
}

function VideoMaker({ shareUrl, ai }: { shareUrl: string; ai: AiReading | null }) {
  const { dossier, bannerImage, find } = useDossier();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ReturnType<typeof createRenderer> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [suggested] = useState(() => suggestTrack(dossier));
  const [track, setTrack] = useState<TrackId>(suggested.id);
  const [soundOn, setSoundOn] = useState(true);
  const [volume, setVolume] = useState(0.6);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [previewing, setPreviewing] = useState<TrackId | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const monitorRef = useRef<GainNode | null>(null);
  const previewVol = useRef<GainNode | null>(null);
  const previewSrc = useRef<AudioBufferSourceNode | null>(null);
  const buffers = useRef(new Map<string, Promise<AudioBuffer>>());

  /** O AudioContext precisa nascer de um toque do usuário (regra dos navegadores). */
  function audioCtx(): AudioContext {
    if (!audioRef.current) {
      const ctx = new AudioContext();
      // "Monitor" = o que sai no alto-falante. Silenciá-lo não tira a música do arquivo.
      const monitor = ctx.createGain();
      monitor.connect(ctx.destination);
      audioRef.current = ctx;
      monitorRef.current = monitor;
    }
    void audioRef.current.resume();
    return audioRef.current;
  }

  // Volume e mudo valem na hora, inclusive durante a prévia.
  useEffect(() => {
    if (previewVol.current) previewVol.current.gain.value = volume;
  }, [volume]);
  useEffect(() => {
    if (monitorRef.current) monitorRef.current.gain.value = speakerMuted ? 0 : 1;
  }, [speakerMuted]);

  function buffer(id: TrackId, seconds: number) {
    const key = `${id}:${seconds.toFixed(2)}`;
    let b = buffers.current.get(key);
    if (!b) {
      b = renderTrack(id, seconds);
      buffers.current.set(key, b);
    }
    return b;
  }

  function stopPreview() {
    try {
      previewSrc.current?.stop();
    } catch {
      /* já parou */
    }
    previewSrc.current = null;
    setPreviewing(null);
  }

  async function preview(id: TrackId) {
    if (previewing === id) return stopPreview();
    stopPreview();
    const ctx = audioCtx();
    setPreviewing(id);
    const buf = await buffer(id, 9);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const vol = ctx.createGain();
    vol.gain.value = volume;
    previewVol.current = vol;
    src.connect(vol).connect(monitorRef.current!);
    src.onended = () => previewSrc.current === src && stopPreview();
    previewSrc.current = src;
    src.start();
  }

  // Para o som e libera o áudio ao fechar.
  useEffect(
    () => () => {
      try {
        previewSrc.current?.stop();
      } catch {
        /* já parou */
      }
      void audioRef.current?.close();
    },
    [],
  );

  // Prepara: fontes + imagens, e desenha um quadro de prévia.
  useEffect(() => {
    if (!canRecord()) {
      setState({ kind: "unsupported" });
      return;
    }
    let alive = true;
    const data = buildVideoData(dossier, {
      shareUrl,
      banner: bannerImage,
      ai,
      findImage: (name) => {
        const g = find(name);
        return g.art?.header ?? g.headerImage;
      },
    });
    (async () => {
      const [images] = await Promise.all([
        loadImages([data.avatar, data.banner, ...data.top.map((g) => g.image)]),
        document.fonts?.ready,
      ]);
      if (!alive) return;
      rendererRef.current = createRenderer(data, images);
      setState({ kind: "ready" });
    })();
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, [dossier, bannerImage, find, shareUrl, ai]);

  // Quadro de prévia sempre que o canvas volta à tela.
  useEffect(() => {
    if (state.kind !== "ready") return;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx && rendererRef.current) rendererRef.current.render(ctx, 1.6);
  }, [state.kind]);

  // Libera o arquivo da memória ao trocar de estado ou sair.
  useEffect(() => () => {
    if (state.kind === "done") URL.revokeObjectURL(state.url);
  }, [state]);

  async function generate() {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const ctl = new AbortController();
    abortRef.current = ctl;
    stopPreview();
    const ctx = soundOn ? audioCtx() : null;
    setState({ kind: "recording", progress: 0 });
    try {
      const audio =
        ctx && monitorRef.current
          ? { ctx, buffer: await buffer(track, renderer.duration + 0.3), volume, monitor: monitorRef.current }
          : undefined;
      const blob = await recordVideo(canvas, renderer, {
        audio,
        signal: ctl.signal,
        onProgress: (progress) => setState({ kind: "recording", progress }),
      });
      const ext = blob.type.includes("mp4") ? "mp4" : "webm";
      const slug = dossier.profile.personaName.replace(/[^\p{L}\p{N}_-]+/gu, "_") || dossier.profile.steamId;
      const file = new File([blob], `profile-gamer-${slug}.${ext}`, { type: blob.type });
      setState({ kind: "done", url: URL.createObjectURL(blob), file });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setState({ kind: "error", message: e instanceof Error ? e.message : "Não deu para gerar o vídeo." });
    }
  }

  async function share(file: File) {
    const data = { files: [file], title: "Meu dossiê gamer", text: `Descubra o seu: ${shareUrl}` };
    if (navigator.canShare?.(data)) {
      try {
        await navigator.share(data);
        return;
      } catch {
        /* cancelado: deixa o botão de baixar */
      }
    } else download(file);
  }

  function download(file: File) {
    if (state.kind !== "done") return;
    const a = document.createElement("a");
    a.href = state.url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  if (state.kind === "unsupported") {
    return (
      <p className="text-sm leading-relaxed text-mute">
        Este navegador não consegue gravar vídeo. Tente pelo Chrome, Edge ou Safari atualizado (no celular ou no
        computador).
      </p>
    );
  }

  const busy = state.kind === "loading" || state.kind === "recording";
  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-mute">
        Um vídeo vertical de ~20 segundos com seus números, jogos e tipo de gamer, pronto para Reels, TikTok ou Status.
        {!ai && " Gere a leitura da IA antes para incluir o seu tipo de gamer."}
      </p>

      <div className="relative mx-auto aspect-[9/16] max-h-[52dvh] overflow-hidden rounded-xl border border-line bg-void">
        {state.kind === "done" ? (
          <video src={state.url} className="h-full w-full" controls autoPlay loop playsInline />
        ) : (
          <canvas ref={canvasRef} width={VIDEO_W} height={VIDEO_H} className="h-full w-full" />
        )}
        {state.kind === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-void/70 text-sm text-mute">
            Preparando as imagens…
          </div>
        )}
      </div>

      {state.kind !== "done" && (
        <TrackPicker
          track={track}
          soundOn={soundOn}
          volume={volume}
          suggested={suggested}
          previewing={previewing}
          disabled={state.kind === "recording"}
          onPick={setTrack}
          onSound={(on) => {
            setSoundOn(on);
            if (!on) stopPreview();
          }}
          onVolume={setVolume}
          onPreview={preview}
        />
      )}

      {state.kind === "recording" && (
        <div aria-live="polite">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${Math.round(state.progress * 100)}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-center gap-3 text-xs text-mute">
            <span>Gravando… deixe esta tela aberta.</span>
            {soundOn && (
              <button
                type="button"
                onClick={() => setSpeakerMuted((m) => !m)}
                className="rounded-md border border-line px-2 py-1 text-ink hover:border-accent hover:text-accent"
              >
                {speakerMuted ? "🔈 Ouvir" : "🔇 Silenciar"}
              </button>
            )}
          </div>
        </div>
      )}
      {state.kind === "error" && <p className="text-sm text-danger">{state.message}</p>}

      {state.kind === "done" ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => share(state.file)}
            className="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-void transition hover:bg-white"
          >
            Compartilhar
          </button>
          <button
            type="button"
            onClick={() => download(state.file)}
            className="rounded-lg border border-line px-4 py-3 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
          >
            Baixar .{state.file.name.split(".").pop()}
          </button>
          <button
            type="button"
            onClick={() => setState({ kind: "ready" })}
            className="col-span-2 py-1 text-xs text-mute hover:text-accent"
          >
            Gerar de novo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={generate}
          disabled={busy}
          className="w-full rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-void shadow-[0_0_30px_rgb(102_192_244/0.3)] transition hover:bg-white disabled:cursor-wait disabled:opacity-60"
        >
          {state.kind === "recording" ? "Gravando…" : "Gerar vídeo"}
        </button>
      )}
    </div>
  );
}

function TrackPicker({
  track,
  soundOn,
  volume,
  suggested,
  previewing,
  disabled,
  onPick,
  onSound,
  onVolume,
  onPreview,
}: {
  track: TrackId;
  soundOn: boolean;
  volume: number;
  suggested: { id: TrackId; reason: string };
  previewing: TrackId | null;
  disabled: boolean;
  onPick: (id: TrackId) => void;
  onSound: (on: boolean) => void;
  onVolume: (v: number) => void;
  onPreview: (id: TrackId) => void;
}) {
  const info = TRACKS.find((t) => t.id === track)!;
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2.5" aria-label="Trilha sonora">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-white">Trilha sonora</span>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
          {soundOn ? "Com som" : "Sem som"}
          <input
            type="checkbox"
            role="switch"
            checked={soundOn}
            onChange={(e) => onSound(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-5 w-9 rounded-full bg-line transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/60 after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4"
          />
        </label>
      </div>

      {soundOn ? (
        <>
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={track === t.id}
                onClick={() => onPick(t.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  track === t.id ? "border-accent bg-accent text-void" : "border-line text-ink hover:border-accent hover:text-accent"
                }`}
              >
                {t.name}
                {t.id === suggested.id && " ★"}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-void-2/70 px-3 py-2">
            <p className="min-w-0 text-xs leading-snug text-mute">
              <span className="text-ink">{info.mood}.</span>
              {info.id === suggested.id && <> Sugerida {suggested.reason}.</>}
            </p>
            <button
              type="button"
              onClick={() => onPreview(info.id)}
              className="shrink-0 rounded-md border border-line px-2.5 py-1.5 text-xs text-ink hover:border-accent hover:text-accent"
            >
              {previewing === info.id ? "■ Parar" : "▶ Ouvir"}
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs text-mute">
            <span className="shrink-0">Volume</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onVolume(Number(e.target.value))}
              className="w-full accent-[var(--color-accent)]"
              aria-label="Volume da música"
            />
            <span className="w-9 shrink-0 text-right font-mono text-ink">{Math.round(volume * 100)}%</span>
          </label>
        </>
      ) : (
        <p className="text-xs text-mute">O vídeo sai sem áudio.</p>
      )}
    </fieldset>
  );
}
