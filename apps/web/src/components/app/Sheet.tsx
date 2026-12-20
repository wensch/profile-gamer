"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const CLOSE_SHEETS = "pg:close-sheets";

/** Fecha os painéis abertos e rola até uma seção da página. */
export function goToSection(id: string) {
  window.dispatchEvent(new Event(CLOSE_SHEETS));
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
}

/**
 * Painel que sobe de baixo (padrão de app no celular). No computador vira um cartão no canto
 * ou, com `wide`, uma janela centralizada e larga (ex.: o editor de vídeo).
 */
export function Sheet({
  open,
  onClose,
  title,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  wide?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Leva o foco para dentro ao abrir e devolve ao botão que abriu ao fechar.
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => back?.focus?.({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      // Prende o Tab dentro do painel.
      if (e.key !== "Tab" || !box.current) return;
      // Só os visíveis (o que está dentro de um <details> fechado não recebe foco).
      const els = [
        ...box.current.querySelectorAll<HTMLElement>(
          'a[href],button:not([disabled]),input:not([disabled]),select,textarea,summary,[tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => {
        const d = el.parentElement?.closest("details");
        const hidden = d && !d.open && el.closest("summary")?.parentElement !== d;
        return !hidden && el.getClientRects().length > 0;
      });
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    // Um atalho de dentro do painel (ex.: "ir para a leitura da IA") fecha todos os painéis.
    window.addEventListener(CLOSE_SHEETS, onClose);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener(CLOSE_SHEETS, onClose);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={`no-print fixed inset-0 z-50 ${wide ? "md:flex md:items-center md:justify-center md:p-6" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div
        ref={box}
        tabIndex={-1}
        className={`animate-sheet outline-none pb-safe absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-x-hidden overflow-y-auto rounded-t-2xl border-t border-line bg-panel shadow-2xl md:rounded-2xl md:border ${
          wide
            ? "md:relative md:inset-auto md:max-h-[92dvh] md:w-full md:max-w-[880px]"
            : "md:inset-x-auto md:right-6 md:bottom-6 md:w-[420px]"
        }`}
      >
        <div className="flex justify-center pt-3 md:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-line" />
        </div>
        <div className="px-5 pt-3 pb-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">{title}</h2>
            <button type="button" onClick={onClose} className="-mr-2 min-h-11 rounded-md px-3 text-sm text-mute hover:text-white">
              Fechar
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
