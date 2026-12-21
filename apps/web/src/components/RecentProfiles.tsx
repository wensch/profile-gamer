"use client";

import { useEffect, useState } from "react";
import { clearRecent, readRecent, type RecentProfile } from "@/lib/recent";

export function RecentProfiles() {
  const [list, setList] = useState<RecentProfile[]>([]);
  useEffect(() => setList(readRecent()), []);
  if (!list.length) return null;

  return (
    <div className="mt-8 w-full">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs tracking-wide text-mute uppercase">Vistos recentemente</span>
        <button
          type="button"
          onClick={() => {
            clearRecent();
            setList([]);
          }}
          className="text-xs text-mute hover:text-white"
        >
          Limpar
        </button>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {list.map((p) => (
          <a
            key={p.slug}
            // <a> comum: carga completa, para o dossiê vir com a CSP dele (nonce).
            href={`/p/${encodeURIComponent(p.slug)}`}
            className="dossier-card flex w-56 shrink-0 snap-start items-center gap-3 p-3 transition hover:border-accent/60"
          >
            {p.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.avatar} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-panel-2 font-bold text-accent">
                {p.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate font-semibold text-white">{p.name}</span>
              <span className="block truncate text-xs text-mute">{p.archetype}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
