"use client";

import { useState } from "react";
import { SocialShare } from "@/components/share/SocialShare";

/** Enviar a comparação: menu do celular quando houver, senão copia; e as redes logo abaixo. */
export function CompareShare({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Eu x amigo · Dossiê Gamer",
          text,
          url,
        });
        return;
      } catch {
        /* cancelado: cai no copiar */
      }
    }
    await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <div className="no-print flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={share}
        className="flex min-h-12 w-full max-w-xs items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-void"
      >
        {copied ? "Link copiado ✓" : "Enviar a comparação ↗"}
      </button>
      <SocialShare url={url} text={text} compact className="justify-center" />
    </div>
  );
}
