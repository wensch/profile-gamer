import type { ReactNode } from "react";
import type { Dossier } from "@app/core/steam";

export function StatusBanner({ dossier }: { dossier: Dossier }) {
  const notes: { tone: "info" | "warn"; text: ReactNode }[] = [];
  if (dossier.source === "demo") {
    notes.push({
      tone: "info",
      text: "Modo demonstração: PixelNômade é uma persona fictícia, criada para mostrar o dossiê. Cole seu perfil na página inicial para gerar o seu.",
    });
  }
  if (dossier.libraryStatus === "no_api_key") {
    notes.push({
      tone: "warn",
      text: "Biblioteca, horas e conquistas ainda não estão disponíveis neste servidor (falta configurar a STEAM_API_KEY). Mostrando só a wishlist.",
    });
  }
  if (dossier.libraryStatus === "private") {
    notes.push({
      tone: "warn",
      text: (
        <>
          A biblioteca deste perfil está privada. Para liberar: Steam → <b>Editar perfil</b> → <b>Configurações de
          privacidade</b> → <b>Detalhes dos jogos: Público</b> (e desmarque “Sempre manter meu tempo de jogo total
          privado”).
        </>
      ),
    });
  }
  if (dossier.wishlistStatus === "private") {
    notes.push({ tone: "warn", text: "A wishlist deste perfil está privada ou vazia." });
  }
  for (const w of dossier.warnings) if (dossier.source !== "demo" && !/STEAM_API_KEY/.test(w)) notes.push({ tone: "warn", text: w });
  if (!notes.length) return null;
  return (
    <div className="space-y-2">
      {notes.map((n, i) => (
        <div
          key={i}
          className={`rounded-md border px-4 py-2.5 text-sm ${
            n.tone === "info" ? "border-accent/30 bg-accent/5 text-ink" : "border-gold/40 bg-gold/5 text-ink"
          }`}
        >
          <span className={`mr-2 font-mono text-xs ${n.tone === "info" ? "text-accent" : "text-gold"}`}>
            {n.tone === "info" ? "[INFO]" : "[AVISO]"}
          </span>
          {n.text}
        </div>
      ))}
    </div>
  );
}
