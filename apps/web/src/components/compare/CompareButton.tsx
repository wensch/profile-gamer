"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { parseSteamInput } from "@app/core/steam";
import { Sheet } from "@/components/app/Sheet";
import { readMe, saveMe } from "@/lib/me";
import { readRecent, type RecentProfile } from "@/lib/recent";

/** "Comparar com o meu": pede o seu perfil (lembrado no aparelho) e abre /comparar/<seu>/<este>. */
export function CompareButton({ query, name, className }: { query: string; name: string; className: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [recent, setRecent] = useState<RecentProfile[]>([]);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRecent(
      readRecent()
        .filter((r) => r.slug.toLowerCase() !== query.toLowerCase())
        .slice(0, 4),
    );
  }, [open, query]);

  // Voltar do comparativo (cache do navegador) não deixa o botão preso em "Abrindo…".
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setLeaving(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function go(raw: string) {
    const parsed = parseSteamInput(raw);
    if (!parsed) {
      setError("Não reconheci esse perfil. Cole o link do seu perfil Steam ou o código de amigo.");
      return;
    }
    saveMe(parsed.value);
    setLeaving(true);
    // Carga completa, como no resto do site (cada página com a própria CSP).
    window.location.assign(`/comparar/${encodeURIComponent(parsed.value)}/${encodeURIComponent(query)}`);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    go(value);
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          // Já abre com o seu perfil preenchido (sem piscar vazio).
          setValue(readMe());
          setOpen(true);
        }}
      >
        Comparar com o meu ⚔
      </button>
      {open &&
        createPortal(
          <Sheet open onClose={() => setOpen(false)} title={`Você x ${name}`}>
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="me-input" className="block text-sm text-ink">
                Qual é o seu perfil Steam?
              </label>
              <input
                id="me-input"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError("");
                }}
                placeholder="Link ou código de amigo"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="go"
                aria-invalid={!!error}
                aria-describedby={error ? "me-error" : undefined}
                className="h-12 w-full rounded-lg border border-line bg-void-2/90 px-3 font-mono text-sm text-white placeholder:text-mute/60 focus:border-accent focus:outline-none"
              />
              {error && (
                <p id="me-error" role="alert" className="text-sm text-danger">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={leaving}
                className="flex min-h-12 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-void disabled:opacity-60"
              >
                {leaving ? "Abrindo a comparação…" : "Comparar"}
              </button>
              {recent.length > 0 && (
                <div>
                  <p className="mb-2 text-xs text-mute">Ou escolha um que você já abriu:</p>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button
                        key={r.slug}
                        type="button"
                        onClick={() => go(r.slug)}
                        className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-xs text-ink hover:border-accent hover:text-accent"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-mute">Seu perfil fica lembrado só neste aparelho.</p>
            </form>
          </Sheet>,
          document.body,
        )}
    </>
  );
}
