"use client";

import { useState } from "react";
import type { InsightId } from "@app/core/steam";
import { Cover } from "@/components/ui/Cover";
import { SteamLink } from "@/components/ui/SteamLink";
import { useDossier } from "@/lib/art";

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

export function Insights() {
  const { dossier, find } = useDossier();
  const [open, setOpen] = useState<InsightId | null>(null);
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {dossier.insights.map((ins) => {
        const expanded = open === ins.id;
        const color = ACCENT[ins.id];
        return (
          <article key={ins.id} className="dossier-card flex flex-col overflow-hidden">
            {ins.items.length > 0 && (
              <div className="relative flex h-28 gap-0.5 overflow-hidden">
                {ins.items.slice(0, 5).map((it) => (
                  <SteamLink key={it.name} appId={find(it.name).appId} name={it.name} className="relative block min-w-0 flex-1 rounded-none">
                    <Cover game={find(it.name)} variant="capsule" showTitle={false} />
                  </SteamLink>
                ))}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
                <span
                  className="font-display pointer-events-none absolute right-4 bottom-1 text-5xl font-black drop-shadow-[0_2px_12px_rgb(0_0_0/0.8)]"
                  style={{ color }}
                >
                  {ins.count}
                </span>
              </div>
            )}
            <div className="flex flex-1 flex-col p-5 pt-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base"
                  style={{ background: `${color}1f`, color, boxShadow: `inset 0 0 0 1px ${color}55` }}
                  aria-hidden
                >
                  {ICON[ins.id]}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-white">
                    {ins.title}
                    {ins.items.length === 0 && <span style={{ color }}> · {ins.count}</span>}
                  </h3>
                  <div className="text-xs text-mute">{ins.tagline}</div>
                </div>
              </div>
              <p className="mt-3 text-sm text-ink">{ins.summary}</p>
              {ins.items.length > 0 && (
                <>
                  <ul className="mt-3 space-y-1">
                    {(expanded ? ins.items : ins.items.slice(0, 4)).map((it) => (
                      <li key={it.name} className="flex flex-wrap justify-between gap-x-3 text-sm">
                        <SteamLink appId={find(it.name).appId} name={it.name} className="-my-2 min-w-0 truncate rounded-sm py-2 text-ink hover:text-accent hover:underline">
                          {it.name}
                        </SteamLink>
                        <span className="ml-auto shrink-0 font-mono text-xs text-mute">{it.detail}</span>
                      </li>
                    ))}
                  </ul>
                  {ins.items.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setOpen(expanded ? null : ins.id)}
                      className="no-print mt-1 inline-flex min-h-11 items-center self-start text-sm font-semibold hover:underline"
                      style={{ color }}
                      aria-expanded={expanded}
                    >
                      {expanded ? "Recolher" : `Ver todos (${ins.items.length})`}
                    </button>
                  )}
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
