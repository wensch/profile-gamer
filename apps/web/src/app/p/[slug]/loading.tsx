export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10" aria-busy="true">
      <div className="dossier-card p-6">
        <div className="section-code animate-pulse">Compilando dossiê…</div>
        <div className="mt-4 flex gap-5">
          <div className="h-24 w-24 animate-pulse rounded-lg bg-panel-2" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-1/2 animate-pulse rounded bg-panel-2" />
            <div className="h-16 w-full animate-pulse rounded bg-panel-2" />
          </div>
        </div>
        <ul className="mt-6 space-y-1 font-mono text-xs text-mute">
          <li>&gt; resolvendo SteamID64…</li>
          <li>&gt; lendo biblioteca, horas e conquistas…</li>
          <li>&gt; hidratando wishlist em lotes de 100…</li>
          <li className="animate-pulse">&gt; cruzando pilares e comportamento…</li>
        </ul>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dossier-card h-40 animate-pulse" />
        ))}
      </div>
    </main>
  );
}
