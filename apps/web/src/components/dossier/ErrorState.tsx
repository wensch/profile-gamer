import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";

const COPY: Record<string, { title: string; body: string }> = {
  PRIVATE_PROFILE: {
    title: "Perfil privado",
    body: "A Steam não liberou os dados deste perfil. O dono do perfil precisa deixá-lo público:",
  },
  NOT_FOUND: { title: "Perfil não encontrado", body: "Confira se o link do perfil está certinho e tente de novo." },
  INVALID_INPUT: {
    title: "Não reconheci esse perfil",
    body: "Cole o link do perfil (steamcommunity.com/id/... ou /profiles/...) ou o código de amigo.",
  },
  RATE_LIMITED: { title: "A Steam pediu uma pausa", body: "Muitas consultas em pouco tempo. Tente de novo em alguns minutos." },
  TOO_MANY: {
    title: "Calma, investigador",
    body: "Você abriu muitos perfis novos em pouco tempo. Os que já abriu continuam liberados; tente outros daqui a pouco.",
  },
  UPSTREAM: { title: "A Steam não respondeu", body: "Pode ser instabilidade momentânea. Tente de novo em instantes." },
};

export function ErrorState({ code, message }: { code: string; message?: string }) {
  const c = COPY[code] ?? COPY.UPSTREAM;
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <div className="dossier-card p-6 sm:p-8">
        <span className="stamp border-danger/50 text-danger">Dossiê indisponível</span>
        <h1 className="mt-4 text-2xl font-bold text-white">{c.title}</h1>
        <p className="mt-2 text-sm text-ink">{c.body}</p>
        {code === "PRIVATE_PROFILE" && (
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-ink">
            <li>Na Steam, abra o seu perfil e clique em <b>Editar perfil</b>.</li>
            <li>Vá em <b>Configurações de privacidade</b>.</li>
            <li>
              Deixe <b>Meu perfil</b> e <b>Detalhes dos jogos</b> como <b>Público</b>.
            </li>
            <li>
              Desmarque <b>“Sempre manter meu tempo de jogo total privado”</b>.
            </li>
            <li>Aguarde alguns minutos e gere o dossiê de novo.</li>
          </ol>
        )}
        {message && code !== "PRIVATE_PROFILE" && <p className="mt-3 font-mono text-xs text-mute">{message}</p>}
        <div className="mt-8">
          <SearchForm autoFocus={false} />
        </div>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          {/* O campo acima já tem "Onde acho meu perfil?"; aqui só o passo de liberar. */}
          {code === "PRIVATE_PROFILE" && (
            <Link href="/como-encontrar" className="text-accent hover:underline">
              Como liberar meu perfil →
            </Link>
          )}
          <Link href="/" className="inline-flex min-h-11 items-center text-mute hover:text-white">
            ← Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}
