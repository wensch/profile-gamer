"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sheet } from "@/components/app/Sheet";

export type DockItem = { id: string; label: string; icon: ReactNode };

const I = {
  ai: <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z" />,
  hall: <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />,
  raio: <path d="M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l7-7" />,
  pilares: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5" />,
  wish: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  explorar: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />,
  video: <path d="M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM16 10l5-3v10l-5-3" />,
  share: <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />,
};

export function dockIcon(name: keyof typeof I) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {I[name]}
    </svg>
  );
}

/** Barra inferior do dossiê no celular: seções + ações (compartilhar/exportar). */
export function MobileDock({ items, actions, extra }: { items: DockItem[]; actions: ReactNode; extra?: ReactNode }) {
  const [active, setActive] = useState(items[0]?.id);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Seção ativa = a última cujo topo já passou de 40% da tela (o observer só via quem mudava
    // e deixava a aba errada acesa no topo e no fim da página).
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = items[0]?.id;
      let best = -Infinity;
      for (const it of items) {
        const top = document.getElementById(it.id)?.getBoundingClientRect().top;
        if (top != null && top <= line && top > best) [best, current] = [top, it.id];
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <>
      <nav
        aria-label="Seções do dossiê"
        className="no-print pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/60 bg-void/90 backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-1">
          {items.map((it) => {
            const on = it.id === active;
            return (
              <a
                key={it.id}
                href={`#${it.id}`}
                aria-current={on ? "true" : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition ${
                  on ? "text-accent" : "text-mute"
                }`}
              >
                <span className={`rounded-full px-3 py-1 transition ${on ? "bg-accent/15" : ""}`}>{it.icon}</span>
                <span className="truncate">{it.label}</span>
              </a>
            );
          })}
          {extra}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium text-mute"
          >
            <span className="rounded-full px-3 py-1">{dockIcon("share")}</span>
            <span>Enviar</span>
          </button>
        </div>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="Compartilhar e exportar">
        {actions}
      </Sheet>
    </>
  );
}
