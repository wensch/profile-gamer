"use client";

import { useEffect, useRef, useState } from "react";
import type { AiReading } from "@app/core/steam";
import { useDossier } from "@/lib/art";
import { goToSection } from "@/components/app/Sheet";
import { fileSlug, SocialShare } from "@/components/share/SocialShare";
import { pickTrack, renderTrack, TRACKS, type TrackId } from "@/lib/soundtrack";
import {
  buildVideoData,
  canRecord,
  createRenderer,
  loadImages,
  recordVideo,
  VIDEO_FORMATS,
  type VideoFormat,
} from "@/lib/video";

type State =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "recording"; progress: number }
  | { kind: "done"; url: string; file: File }
  | { kind: "error"; message: string }
  | { kind: "unsupported" };

export default function VideoMaker({ shareUrl, ai }: { shareUrl: string; ai: AiReading | null }) {
  const { dossier, bannerImage, find } = useDossier();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ReturnType<typeof createRenderer> | null>(null);
  const preparedRef = useRef<{ data: ReturnType<typeof buildVideoData>; images: Map<string, HTMLImageElement> } | null>(null);
  const [format, setFormat] = useState<VideoFormat>("vertical");
  const fmt = VIDEO_FORMATS[format];
  const abortRef = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ kind: "loading" });
  // O vídeo usa a leitura da IA de quando o painel abriu: se ela chegar depois, não
  // reinicia a preparação nem descarta um vídeo já gravado.
  const [aiAtOpen] = useState(ai);
  const previewSeq = useRef(0);
  const [hasAiSection] = useState(() => typeof document !== "undefined" && !!document.getElementById("ia"));
  const suggested = pickTrack(dossier, ai);
  const [track, setTrack] = useState<TrackId>(suggested.id);
  // A leitura da IA pode chegar com o painel aberto: segue a escolha dela até a pessoa trocar.
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!touched) setTrack(suggested.id);
  }, [suggested.id, touched]);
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
    // iPhone: toca mesmo com a chave de silencioso ligada (Safari 17+; ignorado nos demais).
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "playback";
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
    previewSeq.current++;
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
    const seq = previewSeq.current;
    const ctx = audioCtx();
    setPreviewing(id);
    const buf = await buffer(id, 9);
    if (seq !== previewSeq.current) return; // parou ou trocou de trilha enquanto renderizava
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
      previewSeq.current++; // prévia que ainda renderiza não toca depois de fechar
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
      ai: aiAtOpen,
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
      preparedRef.current = { data, images };
      setState({ kind: "ready" });
    })();
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, [dossier, bannerImage, find, shareUrl, aiAtOpen]);

  // Monta o renderizador do formato escolhido e desenha um quadro de prévia
  // sempre que o canvas volta à tela ou o formato muda.
  useEffect(() => {
    if (state.kind !== "ready" || !preparedRef.current) return;
    const { data, images } = preparedRef.current;
    rendererRef.current = createRenderer(data, images, format);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) rendererRef.current.render(ctx, 1.6);
  }, [state.kind, format]);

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
      const slug = fileSlug(dossier.profile.personaName) || dossier.profile.steamId;
      const suffix = format === "square" ? "-quadrado" : "";
      const file = new File([blob], `profile-gamer-${slug}${suffix}.${ext}`, { type: blob.type });
      setState({ kind: "done", url: URL.createObjectURL(blob), file });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setState({ kind: "error", message: e instanceof Error ? e.message : "Não deu para gerar o vídeo." });
    }
  }

  const shareText = `Olha que tipo de jogador ${dossier.profile.personaName} é${ai ? `: "${ai.profileType.name}"` : ""} 🎮 Veja o dossiê:`;

  async function share(file: File) {
    const data = { files: [file], title: `Dossiê gamer de ${dossier.profile.personaName}`, text: `${shareText} ${shareUrl}` };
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
    <div className="grid gap-5 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-7">
      <div
        className={`relative mx-auto overflow-hidden rounded-xl border border-line bg-void md:w-full ${
          format === "square" ? "aspect-square w-[min(100%,34dvh)]" : "aspect-[9/16] w-[min(100%,calc(34dvh*9/16))]"
        }`}
      >
        {state.kind === "done" ? (
          <video src={state.url} className="h-full w-full" controls autoPlay loop playsInline />
        ) : (
          <canvas ref={canvasRef} width={fmt.w} height={fmt.h} className="h-full w-full" />
        )}
        {state.kind === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-void/70 text-sm text-mute">
            Preparando as imagens…
          </div>
        )}
        {state.kind === "recording" && (
          // O canvas continua desenhando por baixo (é ele que está sendo gravado); por cima, o progresso.
          <RecordingOverlay progress={state.progress} seconds={rendererRef.current?.duration ?? 22} />
        )}
      </div>

      <div className="min-w-0 space-y-4">
        {state.kind === "done" ? (
          <ShareVideo
            file={state.file}
            shareUrl={shareUrl}
            shareText={shareText}
            onShare={() => share(state.file)}
            onDownload={() => download(state.file)}
            onAgain={() => setState({ kind: "ready" })}
          />
        ) : (
          <>
            <p className="text-sm leading-relaxed text-mute">
              Um vídeo de ~20 segundos com seus números, jogos e tipo de gamer. Vertical para Reels, TikTok ou Status;
              quadrado para o feed.
            </p>
            <div role="radiogroup" aria-label="Formato do vídeo" className="grid grid-cols-2 gap-2">
              {(Object.keys(VIDEO_FORMATS) as VideoFormat[]).map((id) => {
                const f = VIDEO_FORMATS[id];
                const on = id === format;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={busy}
                    onClick={() => setFormat(id)}
                    className={`flex min-h-11 items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition disabled:opacity-60 ${
                      on ? "border-accent bg-accent/10 text-ink" : "border-line text-mute hover:border-accent/60"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`shrink-0 rounded-[3px] border-2 ${on ? "border-accent" : "border-mute/60"} ${
                        id === "square" ? "h-4 w-4" : "h-5 w-3"
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">{f.label}</span>
                      <span className="block truncate text-xs text-mute">{f.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {!ai && hasAiSection && (
              <button
                type="button"
                onClick={() => goToSection("ia")}
                className="w-full rounded-lg border border-accent/50 bg-accent/10 px-3 py-2.5 text-left text-xs leading-snug text-ink transition hover:bg-accent/20"
              >
                <span className="font-semibold text-accent">✦ Quer que a IA escolha a música?</span> Gere a leitura da IA
                no dossiê e volte aqui: ela também põe o seu tipo de gamer no vídeo. →
              </button>
            )}

            <TrackPicker
              track={track}
              soundOn={soundOn}
              volume={volume}
              suggested={suggested}
              previewing={previewing}
              disabled={state.kind === "recording"}
              onPick={(id) => {
                setTouched(true);
                setTrack(id);
              }}
              onSound={(on) => {
                setSoundOn(on);
                if (!on) stopPreview();
              }}
              onVolume={setVolume}
              onPreview={preview}
            />

            {state.kind === "recording" && (
              <div>
                <div className="flex items-center justify-center gap-3 text-xs text-mute">
                  <span>Deixe esta tela aberta até terminar.</span>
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

            <div className="sticky bottom-0 -mx-5 bg-panel/95 px-5 pt-2 pb-3 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
            <button
              type="button"
              onClick={generate}
              disabled={busy}
              className="relative w-full overflow-hidden rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-void shadow-[0_0_30px_rgb(102_192_244/0.3)] transition hover:bg-white disabled:cursor-wait disabled:opacity-60 disabled:hover:bg-accent"
            >
              {state.kind === "recording" && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-white/45 transition-[width] duration-300"
                  style={{ width: `${Math.round(state.progress * 100)}%` }}
                />
              )}
              <span className="relative">
                {state.kind === "recording" ? `Gerando vídeo… ${Math.round(state.progress * 100)}%` : "Gerar vídeo"}
              </span>
            </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RecordingOverlay({ progress, seconds }: { progress: number; seconds: number }) {
  const pct = Math.round(progress * 100);
  const left = Math.max(1, Math.ceil((1 - progress) * seconds));
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-void/80 px-4 text-center backdrop-blur-[3px]"
    >
      <div
        className="relative h-24 w-24 rounded-full"
        style={{ background: `conic-gradient(var(--color-accent) ${pct * 3.6}deg, var(--color-line) 0deg)` }}
      >
        <span className="absolute inset-[7px] flex items-center justify-center rounded-full bg-panel font-display text-xl font-bold text-white">
          {pct}%
        </span>
      </div>
      <div>
        <p className="text-sm font-semibold text-white">Gerando seu vídeo…</p>
        <p className="mt-0.5 text-xs text-mute">faltam ~{left}s</p>
      </div>
    </div>
  );
}

function ShareVideo({
  file,
  shareUrl,
  shareText,
  onShare,
  onDownload,
  onAgain,
}: {
  file: File;
  shareUrl: string;
  shareText: string;
  onShare: () => void;
  onDownload: () => void;
  onAgain: () => void;
}) {
  // Celular com folha de compartilhar arquivos: o vídeo vai direto para Instagram, TikTok, WhatsApp…
  const [canShareFile] = useState(() => typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] }));
  const ext = file.name.split(".").pop();
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-4">
      <div>
        <p className="font-display text-lg font-bold text-white">Vídeo pronto 🎬</p>
        <p className="mt-1 text-sm leading-relaxed text-mute">
          {canShareFile
            ? "Toque em Compartilhar e escolha Instagram, TikTok, WhatsApp ou onde quiser."
            : "Baixe o vídeo e poste pelo app da rede (Reels, Stories, TikTok, Shorts ou Status)."}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {canShareFile && (
          <button
            type="button"
            onClick={onShare}
            className="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-void transition hover:bg-white"
          >
            Compartilhar vídeo
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onDownload();
            setSaved(true);
          }}
          className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
            canShareFile
              ? "border border-line text-ink hover:border-accent hover:text-accent"
              : "col-span-2 bg-accent text-void hover:bg-white"
          }`}
        >
          {saved ? "Baixado ✓" : `Baixar vídeo (.${ext})`}
        </button>
      </div>
      {saved && (
        <p role="status" className="text-xs leading-relaxed text-mute">
          ✓ Vídeo salvo como <span className="text-ink">{file.name}</span>. Procure em <b>Downloads</b> (no iPhone: app
          Arquivos › Downloads; no Android: Arquivos ou Galeria).
        </p>
      )}

      <div className="rounded-xl border border-line bg-void-2/60 p-3">
        <p className="text-xs font-semibold text-white">Instagram e TikTok</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-xs leading-relaxed text-mute">
          <li>Baixe o vídeo (ou toque em Compartilhar no celular).</li>
          <li>No app, crie um Reels, Story ou vídeo e escolha o arquivo da galeria.</li>
          <li>Cole o link do dossiê na legenda ou num adesivo de link.</li>
        </ol>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-white">Mandar o link do dossiê</p>
        <SocialShare url={shareUrl} text={shareText} />
      </div>

      <button type="button" onClick={onAgain} className="w-full py-1 text-xs text-mute hover:text-accent">
        Gerar de novo (outra música)
      </button>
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
  suggested: { id: TrackId; reason: string; byAi: boolean };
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
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={track === t.id}
                onClick={() => onPick(t.id)}
                className={`min-h-10 shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition md:min-h-0 ${
                  track === t.id ? "border-accent bg-accent text-void" : "border-line text-ink hover:border-accent hover:text-accent"
                }`}
              >
                {t.name}
                {t.id === suggested.id && (suggested.byAi ? " ✦" : " ★")}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-void-2/70 px-3 py-2">
            <p className="min-w-0 text-xs leading-snug text-mute">
              <span className="text-ink">{info.mood}.</span>
              {info.id === suggested.id &&
                (suggested.byAi ? (
                  <>
                    {" "}
                    <span className="text-accent">✦ Escolhida pela IA:</span> {suggested.reason.replace(/\.$/, "")}.
                  </>
                ) : (
                  <> Sugerida {suggested.reason}.</>
                ))}
            </p>
            <button
              type="button"
              onClick={() => onPreview(info.id)}
              className="min-h-10 shrink-0 rounded-md border border-line px-3 py-1.5 text-xs text-ink hover:border-accent hover:text-accent md:min-h-0"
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
