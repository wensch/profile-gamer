// Mural de capas inclinado atrás do hero da página inicial (decorativo).
export function PosterWall({ images }: { images: string[] }) {
  if (images.length < 8) return null;
  const cols = 8;
  const columns = Array.from({ length: cols }, (_, c) => images.filter((_, i) => i % cols === c));
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -inset-x-24 -top-40 flex rotate-[-8deg] gap-4 opacity-[0.22]">
        {columns.map((col, c) => (
          <div key={c} className="flex flex-1 flex-col gap-4" style={{ marginTop: (c % 2) * 90 }}>
            {col.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-xl object-cover" />
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,var(--color-void)_30%,transparent_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-void/40 via-transparent to-void" />
    </div>
  );
}
