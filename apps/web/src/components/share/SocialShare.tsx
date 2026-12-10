"use client";

import { useState } from "react";

type Network = { id: string; name: string; color: string; href: (url: string, text: string) => string };

const e = encodeURIComponent;

/** Redes com link de "postar" na web. Instagram, TikTok e Discord não têm: ver dica abaixo. */
export const NETWORKS: Network[] = [
  { id: "whatsapp", name: "WhatsApp", color: "#25D366", href: (u, t) => `https://wa.me/?text=${e(`${t} ${u}`)}` },
  { id: "telegram", name: "Telegram", color: "#29A9EB", href: (u, t) => `https://t.me/share/url?url=${e(u)}&text=${e(t)}` },
  { id: "x", name: "X", color: "#E7E9EA", href: (u, t) => `https://x.com/intent/post?text=${e(t)}&url=${e(u)}` },
  { id: "threads", name: "Threads", color: "#E7E9EA", href: (u, t) => `https://www.threads.net/intent/post?text=${e(`${t} ${u}`)}` },
  { id: "bluesky", name: "Bluesky", color: "#1185FE", href: (u, t) => `https://bsky.app/intent/compose?text=${e(`${t} ${u}`)}` },
  { id: "facebook", name: "Facebook", color: "#1877F2", href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}` },
  { id: "reddit", name: "Reddit", color: "#FF4500", href: (u, t) => `https://www.reddit.com/submit?url=${e(u)}&title=${e(t)}` },
  { id: "linkedin", name: "LinkedIn", color: "#0A66C2", href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}` },
];

/** Nome de arquivo seguro: sem acentos nem símbolos ("PixelNômade" → "PixelNomade"). */
export function fileSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const chip =
  "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-void-2/70 px-3 py-1.5 text-xs md:min-h-0 font-medium text-ink transition hover:border-accent hover:text-accent";

/** Fileira de redes + copiar link. `compact` mostra só as principais e um "+ redes". */
export function SocialShare({
  url,
  text,
  compact = false,
  className = "",
}: {
  url: string;
  text: string;
  compact?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [all, setAll] = useState(!compact);
  const list = all ? NETWORKS : NETWORKS.slice(0, 3);

  async function copy() {
    await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {list.map((n) => (
        <a key={n.id} className={chip} href={n.href(url, text)} target="_blank" rel="noopener noreferrer">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: n.color }} />
          {n.name}
        </a>
      ))}
      {!all && (
        <button type="button" className={chip} onClick={() => setAll(true)}>
          + redes
        </button>
      )}
      <button type="button" className={chip} onClick={copy}>
        {copied ? "Link copiado ✓" : "Copiar link"}
      </button>
    </div>
  );
}
