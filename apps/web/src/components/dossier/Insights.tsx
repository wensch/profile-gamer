"use client";

import { useState } from "react";
import type { Dossier, InsightId } from "@app/core/steam";

const ICON: Record<InsightId, string> = {
  immersion: "◉",
  triage: "⏱",
  demos: "◇",
  golden: "★",
  family: "⇄",
};

const ACCENT: Record<InsightId, string> = {
  immersion: "#66c0f4",
  triage: "#1a9fff",
  demos: "#a855f7",
  golden: "#f59e0b",
  family: "#14b8a6",
};

export function Insights({ dossier }: { dossier: Dossier }) {
  const [open, setOpen] = useState<InsightId | null>(null);
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {dossier.insights.map((ins) => {
        const expanded = open === ins.id;
        const color = ACCENT[ins.id];
        return (
          <article key={ins.id} className="dossier-card flex flex-col p-5">
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-lg"
                style={{ background: `${color}1a`, color, border: `1px solid ${color}55` }}
                aria-hidden
              >
                {ICON[ins.id]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-white">{ins.title}</h3>
                  <span className="font-mono text-2xl font-bold" style={{ color }}>
                    {ins.count}
                  </span>
                </div>
                <div className="text-xs text-mute">{ins.tagline}</div>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink">{ins.summary}</p>
            {ins.items.length > 0 && (
              <>
                <ul className={`mt-3 space-y-1 overflow-hidden ${expanded ? "" : "max-h-[8.5rem]"}`}>
                  {(expanded ? ins.items : ins.items.slice(0, 5)).map((it) => (
                    <li key={it.name} className="flex justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-ink">{it.name}</span>
                      <span className="shrink-0 font-mono text-xs text-mute">{it.detail}</span>
                    </li>
                  ))}
                </ul>
                {ins.items.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : ins.id)}
                    className="no-print mt-3 self-start text-xs font-medium text-accent hover:underline"
                    aria-expanded={expanded}
                  >
                    {expanded ? "Recolher" : `Ver todos (${ins.items.length})`}
                  </button>
                )}
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}
