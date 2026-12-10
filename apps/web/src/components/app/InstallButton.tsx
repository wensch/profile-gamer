"use client";

import { useEffect, useState } from "react";
import { Sheet } from "./Sheet";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Instalar app": usa o pedido nativo (Android/Chrome) ou ensina o caminho no iPhone. */
export function InstallButton() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [standalone, setStandalone] = useState(true);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setStandalone(isStandalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (standalone || (!prompt && !ios)) return null;

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (prompt) {
            await prompt.prompt();
            await prompt.userChoice.catch(() => null);
            setPrompt(null);
          } else setHelp(true);
        }}
        className="rounded-md border border-accent/50 bg-accent/10 px-2.5 py-1.5 font-mono text-[11px] tracking-wider text-accent"
      >
        INSTALAR APP
      </button>
      <Sheet open={help} onClose={() => setHelp(false)} title="Instalar no iPhone">
        <ol className="list-decimal space-y-3 pl-5 text-sm text-ink">
          <li>
            Abra este site no <b>Safari</b>.
          </li>
          <li>
            Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).
          </li>
          <li>
            Role e toque em <b>Adicionar à Tela de Início</b>.
          </li>
          <li>Pronto: o Profile Gamer abre em tela cheia, como um app.</li>
        </ol>
      </Sheet>
    </>
  );
}
