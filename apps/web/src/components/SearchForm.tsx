"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { parseSteamInput } from "@app/core/steam";

export function SearchForm({ autoFocus = true }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function go(raw: string) {
    const parsed = parseSteamInput(raw);
    if (!parsed) {
      setError("Não reconheci esse perfil. Cole o link do perfil, o código de amigo ou o SteamID64.");
      return;
    }
    setError("");
    start(() => router.push(`/p/${encodeURIComponent(parsed.value)}`));
  }

  return (
    <div className="w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
        }}
        className="group relative flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="steam-input" className="sr-only">
          Perfil Steam
        </label>
        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-mono text-xs text-accent/70">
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
            placeholder="Link, código de amigo ou ID"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="go"
            spellCheck={false}
            className="h-14 w-full rounded-lg border border-line bg-void-2/90 pr-4 pl-11 font-mono text-sm text-white placeholder:text-mute/60 transition focus:border-accent focus:shadow-[0_0_0_4px_rgb(102_192_244/0.15)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={pending || !value.trim()}
          className="h-14 rounded-lg bg-gradient-to-b from-accent to-accent-2 px-7 font-semibold text-void shadow-[0_8px_30px_-10px_rgb(26_159_255/0.8)] transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Investigando…" : "Gerar dossiê"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-mute">
        <button
          type="button"
          onClick={() => go("aceitavel")}
          className="rounded-md border border-gold/50 bg-gold/10 px-3 py-1.5 font-medium text-gold transition hover:bg-gold/20"
        >
          ★ Ver Dossiê Exemplo: Aceitavel
        </button>
        <Link href="/como-encontrar" className="text-xs text-accent underline-offset-2 hover:underline">
          Onde acho meu perfil?
        </Link>
      </div>
    </div>
  );
}
