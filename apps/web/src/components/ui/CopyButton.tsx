"use client";

import { useState } from "react";

export function CopyButton({ value, label, className = "" }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard bloqueado: ignora */
        }
      }}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded border border-line/70 px-3 py-2 font-mono text-xs text-mute transition hover:border-accent hover:text-accent ${className}`}
      aria-label={label ?? `Copiar ${value}`}
    >
      <span>{label ?? value}</span>
      <span aria-hidden className={copied ? "text-green-400" : ""}>
        {copied ? "✓" : "⧉"}
      </span>
    </button>
  );
}
