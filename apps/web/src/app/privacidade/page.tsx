import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacidade e contato",
  description: "Quais dados o Profile Gamer usa, onde ficam, por quanto tempo e como pedir a remoção do seu perfil.",
};

const REPO = "https://github.com/wensch/profile-gamer";
// Fica só na Vercel (não no repositório). Sem ela, a página mostra apenas o GitHub.
const EMAIL = process.env.CONTACT_EMAIL?.trim();

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-2">
      {children}
    </a>
  );
}

function Block({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="font-display text-xl font-bold text-white">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export default function Privacy() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Privacidade e contato</h1>
      <p className="mt-3 text-mute">Atualizada em 28 de dezembro de 2026.</p>
      <p className="mt-5 leading-relaxed text-ink">
        O Profile Gamer lê dados que já são públicos na Steam e monta um dossiê. Não há cadastro, login, anúncios nem
        venda de dados. É um projeto pessoal e independente, mantido por <Ext href="https://github.com/wensch">wensch</Ext>,
        no Brasil.
      </p>

      <Block title="O que buscamos na Steam">
        <p>
          Quando alguém cola um perfil, pedimos à Steam o que ele deixa público: SteamID, apelido, avatar, biblioteca,
          horas jogadas, conquistas e lista de desejos. Nunca pedimos a senha nem acessamos o que está privado.
        </p>
        <p>
          Qualquer pessoa pode gerar o dossiê de um perfil público, e o link pode ser compartilhado. Para impedir isso,
          deixe <b>Detalhes dos jogos</b> ou o perfil inteiro como privado na Steam. O que já estiver em cache some em
          pouco tempo; o que está guardado no banco sai quando você pede.
        </p>
      </Block>

      <Block title="O que fica guardado">
        <ul>
          <li>
            <b>Dados do dossiê:</b> ficam em cache temporário, renovado a cada 15 minutos quando há visitas.
          </li>
          <li>
            <b>Leitura da IA:</b> o texto gerado e o SteamID ficam no banco até uma nova leitura substituir ou você
            pedir a remoção.
          </li>
          <li>
            <b>Jogos da Família Steam:</b> SteamID, jogos e minutos jogados, porque a Steam só mostra os das últimas
            duas semanas. Ficam até você pedir a remoção.
          </li>
          <li>
            <b>Limite de uso da IA:</b> um código gerado a partir do seu IP, que muda a cada dia. É apagado nas
            leituras seguintes, depois de 24 horas.
          </li>
          <li>
            <b>No seu aparelho:</b> os perfis vistos por último e o seu perfil para comparar. Só o seu navegador
            guarda essa lista; limpar os dados do site apaga tudo.
          </li>
        </ul>
        <p>O banco e o servidor ficam nos Estados Unidos.</p>
      </Block>

      <Block title="Leitura com inteligência artificial">
        <p>
          Só acontece quando alguém toca em <b>Gerar leitura com IA</b>. Enviamos ao Google (API do Gemini) um resumo
          com jogos, horas, conquistas e lista de desejos, sem o apelido e sem o SteamID. No plano que usamos, o Google
          pode usar esse conteúdo para melhorar os produtos dele, e revisores humanos podem lê-lo. Veja os{" "}
          <Ext href="https://ai.google.dev/gemini-api/terms">termos do Google</Ext>.
        </p>
      </Block>

      <Block title="Medição de acessos">
        <p>
          Usamos a Vercel Web Analytics para contar visitas, sem cookies. Ela registra a página, o site de origem, o
          país e a região, o tipo de aparelho e o navegador. O perfil consultado não é enviado: a medição só vê que
          alguém abriu “um dossiê”. Veja a{" "}
          <Ext href="https://vercel.com/docs/analytics/privacy-policy">explicação da Vercel</Ext>.
        </p>
      </Block>

      <Block title="Quem participa">
        <ul>
          <li>
            <b>Valve (Steam):</b> origem dos dados. As capas e os avatares são carregados dos servidores dela, que
            recebem o seu IP.
          </li>
          <li>
            <b>Vercel:</b> hospeda o site e mantém registros técnicos de acesso, como IP e página, por tempo limitado.
          </li>
          <li>
            <b>Supabase:</b> guarda o banco de dados.
          </li>
          <li>
            <b>Google:</b> gera a leitura com IA.
          </li>
        </ul>
      </Block>

      <Block title="Seus direitos">
        <p>
          Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar os dados do seu
          perfil e se opor ao uso deles. Tratamos dados públicos da Steam com base no legítimo interesse de oferecer o
          dossiê, e apagamos quando você pede. Também é possível reclamar à{" "}
          <Ext href="https://www.gov.br/anpd">ANPD</Ext>.
        </p>
      </Block>

      <Block id="contato" title="Contato e remoção">
        {EMAIL ? (
          <p>
            Escreva para{" "}
            <a href={`mailto:${EMAIL}`} className="text-accent underline underline-offset-2 [overflow-wrap:anywhere]">
              {EMAIL}
            </a>
            . Para remover um perfil, mande o link dele na Steam. Podemos pedir uma confirmação de que o perfil é seu.
          </p>
        ) : null}
        <p>
          Achou um erro ou tem uma ideia? <Ext href={`${REPO}/issues`}>Abra um aviso no GitHub</Ext>. Lá tudo é público,
          então não escreva dados pessoais.
        </p>
      </Block>

      <p className="mt-10 border-t border-line/50 pt-6 text-sm leading-relaxed text-mute">
        Steam e o logotipo da Steam são marcas da Valve Corporation. O Profile Gamer não é afiliado à Valve nem
        endossado por ela. Se esta política mudar, a data no topo muda junto.
      </p>
      <Link href="/" className="mt-6 inline-block py-2 text-sm text-mute hover:text-white">
        ← Voltar ao início
      </Link>
    </main>
  );
}
