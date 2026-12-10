"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AiReading } from "@app/core/steam";
import { Sheet } from "@/components/app/Sheet";
import { useDossier } from "@/lib/art";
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
    setState({ kind: "recording", progress: 0 });
    try {
      const blob = await recordVideo(canvas, renderer, {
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
          <video src={state.url} className="h-full w-full" controls autoPlay loop muted playsInline />
        ) : (
          <canvas ref={canvasRef} width={VIDEO_W} height={VIDEO_H} className="h-full w-full" />
        )}
        {state.kind === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-void/70 text-sm text-mute">
            Preparando as imagens…
          </div>
        )}
      </div>

      {state.kind === "recording" && (
        <div aria-live="polite">
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-[width]" style={{ width: `${Math.round(state.progress * 100)}%` }} />
          </div>
          <p className="mt-2 text-center text-xs text-mute">Gravando… deixe esta tela aberta.</p>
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
