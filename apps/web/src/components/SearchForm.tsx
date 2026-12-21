"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { parseSteamInput } from "@app/core/steam";

export function SearchForm({ autoFocus = true }: { autoFocus?: boolean }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, setLeaving] = useState(false);
  // Voltando pelo histórico (página restaurada do bfcache), o botão não pode ficar travado.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // O aviso aparece colado no campo e rola para a vista (no iPhone SE ficava fora da tela).
  function showError(msg: string) {
    setError(msg);
    requestAnimationFrame(() =>
      document.getElementById("steam-error")?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  }

  function go(raw: string) {
    if (!raw.trim()) {
      showError("Cole aqui o link do perfil Steam ou o código de amigo.");
      return;
    }
    const parsed = parseSteamInput(raw);
    if (!parsed) {
      showError("Não reconheci esse perfil. Cole o link do perfil (steamcommunity.com/…) ou o código de amigo.");
      return;
    }
    setError("");
    // Carga completa (não navegação suave): o dossiê precisa vir com a própria CSP (nonce);
    // numa navegação suave ele herdaria a da página inicial.
    setLeaving(true);
    window.location.assign(`/p/${encodeURIComponent(parsed.value)}`);
  }

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
        }}
        className="group relative flex flex-col gap-2 sm:flex-row sm:items-start"
      >
        <label htmlFor="steam-input" className="sr-only">
          Perfil Steam
        </label>
        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-7 left-4 -translate-y-1/2 font-mono text-xs text-accent/70">
            &gt;_
          </span>
          <input
            id="steam-input"
            autoFocus={autoFocus}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError("");
            }}
            placeholder="Link ou código de amigo"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="go"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? "steam-error" : undefined}
            className="h-14 w-full rounded-lg border border-line bg-void-2/90 pr-4 pl-11 font-mono text-sm text-white placeholder:text-mute/60 transition focus:border-accent focus:shadow-[0_0_0_4px_rgb(102_192_244/0.15)] focus:outline-none"
          />
          {error && (
            <p id="steam-error" role="alert" className="mt-2 text-sm leading-snug text-danger">
              {error}{" "}
              <Link href="/como-encontrar" className="whitespace-nowrap text-accent underline underline-offset-2">
                Onde acho?
              </Link>
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="h-14 rounded-lg bg-gradient-to-b from-accent to-accent-2 px-7 font-semibold text-void shadow-[0_8px_30px_-10px_rgb(26_159_255/0.8)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Investigando…" : "Gerar dossiê"}
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-mute">
        <button
          type="button"
          onClick={() => go("exemplo")}
          className="min-h-11 rounded-md border border-gold/50 bg-gold/10 px-3 py-2 font-medium text-gold transition hover:bg-gold/20"
        >
          ★ Ver dossiê de exemplo
        </button>
        <Link
          href="/como-encontrar"
          className="inline-flex min-h-10 items-center text-xs text-accent underline-offset-2 hover:underline"
        >
          Onde acho meu perfil?
        </Link>
      </div>
    </div>
  );
}
