"use client";

import { useState } from "react";
import { dossierToMarkdown, dossierToText, type AiReading, type Dossier } from "@app/core/steam";
import { VideoButton } from "./VideoMaker";

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const btn =
  "inline-flex items-center gap-1.5 rounded-md border border-line bg-void-2/70 px-3 py-2 text-xs font-medium text-ink transition hover:border-accent hover:text-accent";

export function ExportBar({
  dossier,
  shareUrl /* absoluta */,
  variant = "bar",
  ai = null,
}: {
  dossier: Dossier;
  shareUrl: string;
  variant?: "bar" | "sheet";
  ai?: AiReading | null;
}) {
  const [shared, setShared] = useState(false);
  const slug = dossier.profile.personaName.replace(/[^\p{L}\p{N}_-]+/gu, "_") || dossier.profile.steamId;
  const base = `dossie-gamer-${slug}`;
  const shareText = `Meu arquétipo gamer: "${dossier.archetype.title}". Descubra o seu:`;

  async function share() {
    const url = shareUrl;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Dossiê Gamer", text: shareText, url });
        return;
      } catch {
        /* cancelado: cai no copiar */
      }
    }
    await navigator.clipboard.writeText(`${shareText} ${url}`).catch(() => {});
    setShared(true);
    setTimeout(() => setShared(false), 1800);
  }

  const encoded = (url: string) => encodeURIComponent(url);

  return (
    <div
      className={
        variant === "sheet"
          ? "no-print grid grid-cols-3 gap-2 [&>*]:justify-center [&>*]:py-3.5 [&>*]:text-sm [&>*:first-child]:col-span-3 [&>*:first-child]:border-transparent [&>*:first-child]:bg-accent [&>*:first-child]:font-semibold [&>*:first-child]:text-void [&>*:nth-child(2)]:col-span-3 [&>*:nth-child(2)]:border-accent/60 [&>*:nth-child(2)]:text-accent"
          : "no-print flex flex-wrap items-center gap-2"
      }
    >
      <button type="button" className={`${btn} border-accent/60 bg-accent/10 text-accent`} onClick={share}>
        {shared ? "Link copiado ✓" : "Compartilhar ↗"}
      </button>
      <VideoButton shareUrl={shareUrl} ai={ai} className={`${btn} border-accent/60 text-accent`} />
      <a
        className={btn}
        target="_blank"
        rel="noreferrer"
        href={`https://twitter.com/intent/tweet?text=${encoded(shareText)}&url=${encoded(shareUrl)}`}
      >
        Postar no X
      </a>
      <a
        className={btn}
        target="_blank"
        rel="noreferrer"
        href={`https://wa.me/?text=${encoded(`${shareText} ${shareUrl}`)}`}
      >
        WhatsApp
      </a>
      {variant === "bar" && <span className="mx-1 hidden h-5 w-px bg-line sm:block" />}
      <button type="button" className={btn} onClick={() => download(`${base}.md`, dossierToMarkdown(dossier), "text/markdown")}>
        .md
      </button>
      <button type="button" className={btn} onClick={() => download(`${base}.txt`, dossierToText(dossier), "text/plain")}>
        .txt
      </button>
      <button
        type="button"
        className={btn}
        onClick={() => download(`${base}.json`, JSON.stringify(dossier, null, 2), "application/json")}
      >
        .json
      </button>
      <button type="button" className={btn} onClick={() => window.print()}>
        PDF
      </button>
    </div>
  );
}
