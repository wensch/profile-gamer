"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AiReading } from "@app/core/steam";
import { Sheet } from "@/components/app/Sheet";

// O editor (canvas, gravação, sintetizador) só baixa quando alguém abre o painel.
const VideoMaker = dynamic(() => import("./VideoMakerPanel"), {
  ssr: false,
  loading: () => <p className="py-10 text-center text-sm text-mute">Abrindo o editor de vídeo…</p>,
});

/** Botão + painel que gera o vídeo (vertical ou quadrado) do dossiê no próprio navegador. */
export function VideoButton({
  shareUrl,
  ai,
  className,
  children = "Vídeo ▶",
}: {
  shareUrl: string;
  ai: AiReading | null;
  className: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open &&
        createPortal(
          <Sheet open onClose={close} title="Vídeo do dossiê" wide>
            <VideoMaker shareUrl={shareUrl} ai={ai} />
          </Sheet>,
          document.body,
        )}
    </>
  );
}

