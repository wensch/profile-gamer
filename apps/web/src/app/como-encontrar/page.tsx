import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SearchForm } from "@/components/SearchForm";

export const metadata: Metadata = {
  title: "Como achar seu perfil Steam",
  description: "Passo a passo para copiar o link do seu perfil Steam (celular, computador ou navegador) e deixá-lo público.",
};

type Way = { id: string; tag: string; title: string; hint: string; steps: ReactNode[] };

const WAYS: Way[] = [
  {
    id: "celular",
    tag: "Mais fácil",
    title: "No app da Steam (celular)",
    hint: "Você vai copiar o código de amigo: um número curto.",
    steps: [
      <>
        Abra o app da <b>Steam</b> e toque no ícone de <b>Amigos</b>.
      </>,
      <>
        Toque em <b>Adicionar amigo</b>.
      </>,
      <>
        Copie o número em <b>Seu código de amigo</b> (ex.: <code>242548229</code>).
      </>,
      <>Cole aqui na busca. Pronto!</>,
    ],
  },
  {
    id: "computador",
    tag: "Steam no PC",
    title: "No programa da Steam (computador)",
    hint: "Você vai copiar o link do perfil.",
    steps: [
      <>
        No menu de cima, passe o mouse no seu <b>nome</b> e clique em <b>Perfil</b>.
      </>,
      <>
        Clique com o botão direito num espaço vazio da página e escolha <b>Copiar URL da página</b>.
      </>,
      <>
        O link fica assim: <code>steamcommunity.com/id/seu-apelido</code> ou <code>steamcommunity.com/profiles/7656…</code>
      </>,
      <>Cole aqui na busca.</>,
    ],
  },
  {
    id: "navegador",
    tag: "Navegador",
    title: "No site da Steam (navegador)",
    hint: "Funciona no celular e no computador.",
    steps: [
      <>
        Entre em <b>steamcommunity.com</b> com a sua conta.
      </>,
      <>
        Clique no seu <b>nome</b> no topo e depois em <b>Perfil</b>.
      </>,
      <>
        Copie o endereço da barra do navegador e cole aqui.
      </>,
    ],
  },
];

const FORMATS = [
  ["Link do perfil", "steamcommunity.com/id/aceitave1"],
  ["Link com número", "steamcommunity.com/profiles/76561198202813957"],
  ["Apelido da URL", "aceitave1"],
  ["Código de amigo", "242548229"],
  ["SteamID64", "76561198202813957"],
  ["SteamID3", "[U:1:242548229]"],
];

const PROBLEMS: [string, ReactNode][] = [
  [
    "Digitei meu nome e não achou",
    <>
      O <b>nome que aparece</b> na Steam não é o apelido da URL. Use o link do perfil ou o código de amigo, que nunca
      falham.
    </>,
  ],
  [
    "Aparece “Perfil privado”",
    <>
      Deixe <b>Meu perfil</b> como Público (passo a passo abaixo). Depois de mudar, espere alguns minutos e tente de
      novo.
    </>,
  ],
  [
    "As horas aparecem zeradas ou a biblioteca vazia",
    <>
      Falta liberar <b>Detalhes dos jogos</b> e desmarcar <b>“Sempre manter meu tempo de jogo total privado”</b>.
    </>,
  ],
  [
    "A wishlist não aparece",
    <>A lista de desejos segue a mesma regra de Detalhes dos jogos: precisa estar como Público.</>,
  ],
];

function StepList({ steps }: { steps: ReactNode[] }) {
  return (
    <ol className="mt-4 space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-xs font-bold text-accent">
            {i + 1}
          </span>
          <span className="pt-0.5 [&_code]:rounded [&_code]:bg-void-2 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-accent">
            {s}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function HowToFind() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <span className="stamp border-accent/40 text-accent">Guia rápido · 1 minuto</span>
      <h1 className="font-display mt-4 text-3xl font-bold text-white sm:text-4xl">Como achar seu perfil Steam</h1>
      <p className="mt-3 text-mute">
        São dois passos: <b className="text-ink">copiar</b> o seu perfil e <b className="text-ink">deixá-lo público</b>.
        Escolha onde você está:
      </p>

      <nav aria-label="Onde você está" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4">
        {WAYS.map((w) => (
          <a
            key={w.id}
            href={`#${w.id}`}
            className="shrink-0 rounded-full border border-line bg-panel px-4 py-2 text-sm text-ink hover:border-accent hover:text-accent"
          >
            {w.title.split(" (")[0]}
          </a>
        ))}
        <a
          href="#privacidade"
          className="shrink-0 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 text-sm text-gold"
        >
          Deixar público
        </a>
      </nav>

      <section className="mt-10">
        <h2 className="section-code">PASSO 1 · COPIAR O PERFIL</h2>
        <div className="mt-4 space-y-5">
          {WAYS.map((w) => (
            <article key={w.id} id={w.id} className="dossier-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-accent/15 px-2 py-0.5 font-mono text-[10px] tracking-wider text-accent uppercase">
                  {w.tag}
                </span>
                <h3 className="font-display text-lg font-bold text-white">{w.title}</h3>
              </div>
              <p className="mt-1 text-sm text-mute">{w.hint}</p>
              <StepList steps={w.steps} />
            </article>
          ))}
        </div>
      </section>

      <section id="privacidade" className="mt-12">
        <h2 className="section-code">PASSO 2 · DEIXAR PÚBLICO</h2>
        <article className="dossier-card mt-4 border-l-2 border-l-gold p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-white">Configurações de privacidade</h3>
          <p className="mt-1 text-sm text-mute">
            Sem isso a Steam não libera horas, conquistas nem wishlist. Ninguém consegue ver nada além do que já seria
            público no seu perfil.
          </p>
          <StepList
            steps={[
              <>
                Abra{" "}
                <a
                  href="https://steamcommunity.com/my/edit/settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline underline-offset-2"
                >
                  steamcommunity.com/my/edit/settings
                </a>{" "}
                (ou Perfil → Editar perfil → Configurações de privacidade).
              </>,
              <>
                Em <b>Meu perfil</b>, escolha <b>Público</b>.
              </>,
              <>
                Em <b>Detalhes dos jogos</b>, escolha <b>Público</b>.
              </>,
              <>
                Desmarque <b>“Sempre manter meu tempo de jogo total privado”</b>.
              </>,
              <>A Steam salva sozinha. Espere alguns minutos e gere o dossiê.</>,
            ]}
          />
        </article>
      </section>

      <section className="mt-12">
        <h2 className="section-code">O QUE POSSO COLAR</h2>
        <div className="dossier-card mt-4 divide-y divide-line/50">
          {FORMATS.map(([label, ex]) => (
            <div key={label} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-ink">{label}</span>
              <code className="truncate font-mono text-xs text-accent">{ex}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="section-code">DEU ERRADO?</h2>
        <div className="mt-4 space-y-3">
          {PROBLEMS.map(([q, a]) => (
            <details key={q} className="dossier-card group p-5">
              <summary className="cursor-pointer list-none font-semibold text-white marker:hidden">
                <span className="mr-2 inline-block text-accent transition group-open:rotate-90">›</span>
                {q}
              </summary>
              <p className="mt-2 pl-5 text-sm leading-relaxed text-ink">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="section-code">TUDO PRONTO</h2>
        <div className="dossier-card mt-4 p-5 sm:p-6">
          <SearchForm autoFocus={false} />
        </div>
        <Link href="/" className="mt-6 inline-block text-sm text-mute hover:text-white">
          ← Voltar ao início
        </Link>
      </section>
    </main>
  );
}
