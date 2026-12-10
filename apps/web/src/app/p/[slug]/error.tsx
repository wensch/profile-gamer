"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-2xl font-bold text-white">Algo deu errado ao montar o dossiê</h1>
      <p className="mt-2 text-sm text-mute">Pode ser instabilidade na Steam. Tente novamente.</p>
      <button onClick={reset} className="mt-6 rounded-md bg-accent px-5 py-2 font-semibold text-void">
        Tentar de novo
      </button>
    </main>
  );
}
