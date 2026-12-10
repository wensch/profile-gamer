import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SearchForm } from "@/components/SearchForm";
import { Avatar, Chip, Line, Menu, PasteHere, WayCard, type DemoFrame, type Device } from "@/components/guide/GuideDemo";

export const metadata: Metadata = {
  title: "Como achar um perfil Steam",
  description: "Passo a passo animado para copiar o link de um perfil Steam (o seu ou de qualquer pessoa) e deixá-lo público.",
};

const PERSON = "steamcommunity.com/id/seu-apelido";

type Way = { id: string; tag: string; title: string; hint: string; steps: ReactNode[]; device: Device; frames: DemoFrame[] };

/** Tela genérica de um perfil (para os quadros do PC e do navegador). */
function ProfileScreen({ menu }: { menu?: ReactNode }) {
  return (
    <div className="relative h-full p-3">
      <div className="flex items-center gap-2">
        <Avatar size={30} />
        <div className="w-24 space-y-1">
          <Line w="80%" strong />
          <Line w="55%" />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="h-7 rounded bg-panel-2/80" />
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        <Line w="90%" />
        <Line w="70%" />
      </div>
      {menu}
    </div>
  );
}

function DesktopTop({ open }: { open?: boolean }) {
  return (
    <div className="relative flex items-center gap-2 border-b border-line/60 px-3 py-2 text-[9px] font-semibold text-mute">
      <span>LOJA</span>
      <span>BIBLIOTECA</span>
      <span>COMUNIDADE</span>
      <span className={`ml-auto rounded px-1.5 py-0.5 ${open ? "bg-panel-2 text-white" : "text-accent"}`}>seu nome ▾</span>
      {open && <Menu items={["Atividade", "Perfil", "Amigos"]} target="Perfil" className="top-7 right-2" />}
    </div>
  );
}

const WAYS: Way[] = [
  {
    id: "celular",
    tag: "Mais fácil",
    title: "No app da Steam (celular)",
    hint: "Você vai copiar o código de amigo: um número curto.",
    device: "phone",
    steps: [
      <>
        Abra o app da <b>Steam</b> e toque no ícone de <b>Amigos</b>.
      </>,
      <>
        Toque em <b>Adicionar amigo</b>.
      </>,
      <>
        Copie o número em <b>Seu código de amigo</b> (ex.: <code>123456789</code>).
      </>,
      <>Cole aqui na busca. Pronto!</>,
    ],
    frames: [
      {
        pointer: "tap",
        screen: (
          <div className="flex h-full flex-col">
            <div className="space-y-2 p-3">
              <Line w="45%" strong />
              <span className="block h-16 rounded-md bg-panel-2/80" />
              <div className="grid grid-cols-2 gap-1.5">
                <span className="h-12 rounded bg-panel-2/60" />
                <span className="h-12 rounded bg-panel-2/60" />
              </div>
              <Line w="80%" />
              <Line w="60%" />
            </div>
            <div className="mt-auto flex justify-around border-t border-line/60 px-1 py-2 text-[9px] text-mute">
              <span>Loja</span>
              <span>Chat</span>
              <Chip target>Amigos</Chip>
              <span>Menu</span>
            </div>
          </div>
        ),
      },
      {
        pointer: "tap",
        screen: (
          <div className="space-y-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-[11px] font-bold text-white">Amigos</span>
              <Chip target>+ Adicionar amigo</Chip>
            </div>
            {[70, 55, 80, 60].map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <Avatar size={20} />
                <Line w={`${w}%`} />
              </div>
            ))}
          </div>
        ),
      },
      {
        pointer: "tap",
        screen: (
          <div className="space-y-3 p-3">
            <span className="text-[11px] font-bold text-white">Adicionar amigo</span>
            <div className="rounded-md border border-line bg-panel p-2.5">
              <span className="text-[9px] text-mute">Seu código de amigo</span>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] font-bold text-white">123456789</span>
                <Chip target>Copiar</Chip>
              </div>
            </div>
            <Line w="85%" />
            <Line w="60%" />
          </div>
        ),
      },
      { pointer: "tap", screen: <PasteHere value="123456789" /> },
    ],
  },
  {
    id: "computador",
    tag: "Steam no PC",
    title: "No programa da Steam (computador)",
    hint: "Você vai copiar o link do perfil.",
    device: "window",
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
    frames: [
      {
        pointer: "click",
        screen: (
          <>
            <DesktopTop open />
            <div className="space-y-2 p-3">
              <span className="block h-14 rounded bg-panel-2/70" />
              <Line w="70%" />
            </div>
          </>
        ),
      },
      {
        pointer: "rightclick",
        screen: (
          <>
            <DesktopTop />
            <ProfileScreen menu={<Menu items={["Voltar", "Recarregar", "Copiar URL da página"]} target="Copiar URL da página" className="top-14 right-6" />} />
          </>
        ),
      },
      {
        pointer: "none",
        screen: (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
            <span className="text-[10px] text-mute">Copiado:</span>
            <span data-target className="rounded-md border border-gold/60 bg-gold/10 px-2 py-1.5 font-mono text-[10px] break-all text-gold">
              {PERSON}
            </span>
          </div>
        ),
      },
      { pointer: "click", screen: <PasteHere value={PERSON} /> },
    ],
  },
  {
    id: "navegador",
    tag: "Navegador",
    title: "No site da Steam (navegador)",
    hint: "Funciona no celular e no computador.",
    device: "browser",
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
    frames: [
      {
        pointer: "click",
        address: "steamcommunity.com",
        screen: (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4">
            <span className="text-[11px] font-bold text-white">Entrar</span>
            <span className="h-5 w-32 rounded bg-panel-2" />
            <span className="h-5 w-32 rounded bg-panel-2" />
            <Chip target className="w-32">
              Entrar
            </Chip>
          </div>
        ),
      },
      { pointer: "click", address: "steamcommunity.com", screen: <DesktopTop open /> },
      {
        pointer: "click",
        address: PERSON,
        screen: (
          <div className="relative h-full">
            <span data-target className="absolute top-0 left-1/2 block h-1 w-1" />
            <ProfileScreen />
            <span className="absolute top-2 left-1/2 -translate-x-1/2 rounded bg-gold px-1.5 py-0.5 text-[9px] font-bold text-void">
              ↑ copie o endereço
            </span>
          </div>
        ),
      },
    ],
  },
  {
    id: "outra-pessoa",
    tag: "Qualquer perfil",
    title: "Perfil de outra pessoa",
    hint: "Funciona com qualquer perfil público, sem login. Só precisa achar o link.",
    device: "window",
    steps: [
      <>
        Na sua <b>lista de amigos</b> (ou num grupo, comentário ou partida), clique com o botão direito no nome da
        pessoa e escolha <b>Ver perfil</b>.
      </>,
      <>
        Na página dela, botão direito → <b>Copiar URL da página</b> (no navegador, copie a barra de endereço).
      </>,
      <>
        Sem Steam aberta? Peça à pessoa o <b>link do perfil</b> ou o <b>código de amigo</b>.
      </>,
      <>Cole aqui na busca.</>,
    ],
    frames: [
      {
        pointer: "rightclick",
        screen: (
          <div className="relative h-full p-3">
            <span className="text-[10px] font-bold text-white">Amigos</span>
            <div className="mt-2 space-y-2">
              {["Ana", "Rafa", "Leo", "Bia"].map((n) => (
                <div key={n} className="flex items-center gap-2">
                  <Avatar size={18} />
                  <span className={`text-[10px] ${n === "Rafa" ? "font-semibold text-white" : "text-mute"}`}>{n}</span>
                </div>
              ))}
            </div>
            <Menu items={["Enviar mensagem", "Ver perfil", "Convidar"]} target="Ver perfil" className="top-12 left-20" />
          </div>
        ),
      },
      {
        pointer: "rightclick",
        screen: <ProfileScreen menu={<Menu items={["Voltar", "Recarregar", "Copiar URL da página"]} target="Copiar URL da página" className="top-10 right-6" />} />,
      },
      {
        pointer: "none",
        screen: (
          <div className="flex h-full flex-col justify-center gap-2 p-4">
            <span className="self-end rounded-lg rounded-br-sm bg-accent/20 px-2.5 py-1.5 text-[10px] text-white">
              me manda o link do seu perfil da Steam?
            </span>
            <span data-target className="self-start rounded-lg rounded-bl-sm bg-panel-2 px-2.5 py-1.5 font-mono text-[10px] break-all text-accent">
              steamcommunity.com/id/rafa
            </span>
          </div>
        ),
      },
      { pointer: "click", screen: <PasteHere value="steamcommunity.com/id/rafa" /> },
    ],
  },
];

const SETTINGS = "steamcommunity.com/my/edit/settings";

function PrivacyRow({ label, value, target }: { label: string; value: string; target?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line/50 py-1.5">
      <span className="text-[10px] text-ink">{label}</span>
      <Chip target={target}>{value} ▾</Chip>
    </div>
  );
}

function PrivacyScreen({ step }: { step: number }) {
  return (
    <div className="h-full p-3">
      <span className="text-[11px] font-bold text-white">Configurações de privacidade</span>
      <div className="mt-2">
        <PrivacyRow label="Meu perfil" value={step >= 1 ? "Público" : "Privado"} target={step === 1} />
        <PrivacyRow label="Detalhes dos jogos" value={step >= 2 ? "Público" : "Privado"} target={step === 2} />
        <label className="mt-2 flex items-start gap-1.5 text-[9px] leading-snug text-mute">
          <span
            data-target={step === 3 || undefined}
            className={`mt-px flex h-3 w-3 shrink-0 items-center justify-center rounded-sm border ${
              step >= 3 ? "border-accent" : "border-ink bg-ink text-void"
            }`}
          >
            {step < 3 && "✓"}
          </span>
          Sempre manter meu tempo de jogo total privado
        </label>
      </div>
      {step === 4 && (
        <span data-target className="mt-3 inline-block rounded bg-accent/15 px-2 py-1 text-[10px] font-semibold text-accent">
          ✓ Salvo automaticamente
        </span>
      )}
    </div>
  );
}

const PRIVACY: Way = {
  id: "privacidade-passos",
  tag: "Obrigatório",
  title: "Configurações de privacidade",
  hint: "Sem isso a Steam não libera horas, conquistas nem wishlist. Ninguém vê nada além do que já seria público no perfil.",
  device: "browser",
  steps: [
    <>
      Abra{" "}
      <a href={`https://${SETTINGS}`} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
        {SETTINGS}
      </a>{" "}
      (ou Perfil → Editar perfil → Privacidade).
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
  ],
  frames: [0, 1, 2, 3, 4].map((step) => ({
    pointer: step === 0 || step === 4 ? ("none" as const) : ("click" as const),
    address: SETTINGS,
    screen: <PrivacyScreen step={step} />,
  })),
};

const NAV_LABEL: Record<string, string> = {
  celular: "Celular",
  computador: "Computador",
  navegador: "Navegador",
  "outra-pessoa": "Outra pessoa",
};

const FORMATS = [
  ["Link do perfil", "steamcommunity.com/id/pixelnomade"],
  ["Link com número", "steamcommunity.com/profiles/76561198083722517"],
  ["Apelido da URL", "pixelnomade"],
  ["Código de amigo", "123456789"],
  ["SteamID64", "76561198083722517"],
  ["SteamID3", "[U:1:123456789]"],
];

const PROBLEMS: [string, ReactNode][] = [
  [
    "Preciso fazer login para ver o perfil de alguém?",
    <>
      Não. Aqui ninguém faz login: qualquer perfil <b>público</b> funciona, seu ou de outra pessoa. Só é preciso o
      link, o código de amigo ou o apelido da URL. Se o perfil da pessoa for privado, só ela pode liberar.
    </>,
  ],
  [
    "Sei só o nome da pessoa na Steam",
    <>
      O nome que aparece pode ser repetido e mudar a qualquer hora, então não serve para achar o perfil. Peça o link
      ou o código de amigo, ou abra o perfil pela sua lista de amigos (passo a passo acima).
    </>,
  ],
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

export default function HowToFind() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <span className="stamp border-accent/40 text-accent">Guia rápido · 1 minuto</span>
      <h1 className="font-display mt-4 text-3xl font-bold text-white sm:text-4xl">Como achar um perfil Steam</h1>
      <p className="mt-3 text-mute">
        Funciona com o seu perfil ou o de qualquer pessoa, sem login aqui: basta <b className="text-ink">copiar o link</b>{" "}
        e o perfil estar <b className="text-ink">público</b>. Escolha por onde:
      </p>

      <nav aria-label="Onde você está" className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4">
        {WAYS.map((w) => (
          <a
            key={w.id}
            href={`#${w.id}`}
            className="shrink-0 rounded-full border border-line bg-panel px-4 py-2 text-sm text-ink hover:border-accent hover:text-accent"
          >
            {NAV_LABEL[w.id]}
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
            <WayCard key={w.id} {...w} />
          ))}
        </div>
      </section>

      <section id="privacidade" className="mt-12">
        <h2 className="section-code">PASSO 2 · DEIXAR PÚBLICO</h2>
        <div className="mt-4">
          <WayCard {...PRIVACY} />
        </div>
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
