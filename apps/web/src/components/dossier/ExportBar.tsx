"use client";

import { useState } from "react";
import { dossierToMarkdown, dossierToText, type AiReading, type Dossier } from "@app/core/steam";
import { fileSlug, SocialShare } from "@/components/share/SocialShare";
import { CompareButton } from "@/components/compare/CompareButton";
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
  query,
  ensureFull,
}: {
  dossier: Dossier;
  /** Perfil grande: busca as listas completas antes de montar o .md/.txt. */
  ensureFull?: () => Promise<Dossier>;
  /** Para baixar o .json completo do servidor (a página recebe uma versão enxuta). */
  query?: string;
  shareUrl: string;
  variant?: "bar" | "sheet";
  ai?: AiReading | null;
}) {
  const [shared, setShared] = useState(false);
  const slug = fileSlug(dossier.profile.personaName) || dossier.profile.steamId;
  const base = `dossie-gamer-${slug}`;
  // Neutro: quem compartilha nem sempre é o dono do perfil (ex.: mãe mandando o do filho).
  // Tom de conversa (vai para família e amigos); o convite "faça o seu" fica no fim do dossiê.
  const shareText = `Olha que tipo de jogador ${dossier.profile.personaName} é: "${dossier.archetype.title}" 🎮 Veja o dossiê:`;

  // O arquivo lista todos os jogos: sem as listas completas, avisa em vez de baixar pela metade.
  async function complete(): Promise<Dossier | null> {
    if (!ensureFull) return dossier;
    return ensureFull().catch(() => {
      alert("Não deu para carregar a lista completa de jogos. Confira a internet e tente de novo.");
      return null;
    });
  }
  async function downloadText(ext: "md" | "txt") {
    const d = await complete();
    if (!d) return;
    if (ext === "md") download(`${base}.md`, dossierToMarkdown(d), "text/markdown");
    else download(`${base}.txt`, dossierToText(d), "text/plain");
  }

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

  const files = (
    <>
      <button type="button" className={btn} onClick={() => window.print()}>
        PDF
      </button>
      <button type="button" className={btn} onClick={() => downloadText("md")}>
        .md
      </button>
      <button type="button" className={btn} onClick={() => downloadText("txt")}>
        .txt
      </button>
      <button
        type="button"
        className={btn}
        onClick={async () => {
          let full: unknown = dossier;
          if (query) {
            const res = await fetch(`/api/steam/analyze?q=${encodeURIComponent(query)}`).catch(() => null);
            if (res?.ok) full = await res.json().catch(() => dossier);
          }
          download(`${base}.json`, JSON.stringify(full, null, 2), "application/json");
        }}
      >
        .json
      </button>
    </>
  );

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
      <SocialShare
        url={shareUrl}
        text={shareText}
        compact={variant === "bar"}
        className={variant === "sheet" ? "col-span-3 justify-center py-1!" : ""}
      />
      {query && (
        <CompareButton
          query={query}
          name={dossier.profile.personaName}
          className={`${btn} ${variant === "sheet" ? "col-span-3" : ""}`}
        />
      )}
      {variant === "sheet" ? (
        // No celular os arquivos ficam recolhidos: o destaque é compartilhar e o vídeo.
        <details className="group col-span-3 py-0!">
          <summary className="cursor-pointer list-none py-2 text-center text-xs text-mute [&::-webkit-details-marker]:hidden">
            Baixar arquivos (PDF, .md, .txt, .json) <span className="inline-block transition group-open:rotate-180">▾</span>
          </summary>
          <div className="grid grid-cols-4 gap-2 [&>*]:justify-center">{files}</div>
        </details>
      ) : (
        // Arquivos agrupados: a barra fica com compartilhar/vídeo/redes em destaque.
        <details className="group relative">
          <summary className={`${btn} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            Baixar <span className="transition group-open:rotate-180">▾</span>
          </summary>
          <div className="absolute right-0 z-20 mt-2 flex gap-1.5 rounded-lg border border-line bg-panel p-2 shadow-xl">
            {files}
          </div>
        </details>
      )}
    </div>
  );
}
