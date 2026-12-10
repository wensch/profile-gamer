import { SearchForm } from "@/components/SearchForm";

const FEATURES = [
  { code: "01", title: "Arquétipo Gamer", text: "Um título único gerado a partir do que você joga e do que deseja." },
  { code: "02", title: "Raio-X Numérico", text: "Taxa de ativação, concentração de horas, platinas e ticket médio." },
  { code: "03", title: "Pilares de Gênero", text: "Sobrevivência, soulslike, terror, puzzles, indies: onde vão suas horas." },
  { code: "04", title: "Padrão 8 ou 80", text: "Imersão total, triagem rápida, caçador de demos e backlog de ouro." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="relative flex min-h-[calc(100dvh-9rem)] flex-col items-center justify-center py-16 text-center">
        <span className="stamp animate-rise border-accent/40 text-accent">Arquivo aberto · acesso público</span>
        <h1 className="mt-6 max-w-3xl animate-rise text-4xl leading-tight font-bold tracking-tight text-white [animation-delay:60ms] sm:text-6xl">
          O dossiê de inteligência do seu{" "}
          <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">perfil gamer</span>
        </h1>
        <p className="mt-5 max-w-xl animate-rise text-base text-mute [animation-delay:120ms] sm:text-lg">
          Cole o link do seu perfil Steam. Cruzamos biblioteca, horas, conquistas e wishlist para revelar quem você é
          como jogador.
        </p>
        <div className="mt-10 w-full max-w-2xl animate-rise text-left [animation-delay:180ms]">
          <SearchForm />
        </div>
        <p className="mt-6 max-w-xl text-xs text-mute/80">
          Requisito: em Steam → Editar perfil → Privacidade, deixe <b className="text-ink">Perfil</b> e{" "}
          <b className="text-ink">Detalhes dos jogos</b> como <b className="text-ink">Público</b>.
        </p>
      </section>

      <section className="grid gap-4 pb-16 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <div key={f.code} className="dossier-card p-5">
            <div className="section-code">§{f.code}</div>
            <h2 className="mt-2 font-semibold text-white">{f.title}</h2>
            <p className="mt-1 text-sm text-mute">{f.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
