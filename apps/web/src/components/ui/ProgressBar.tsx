export function ProgressBar({
  value,
  color,
  gold = false,
  className = "",
}: {
  value: number; // 0..1
  color?: string;
  gold?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-void-2 ${className}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out ${
          gold ? "bg-gradient-to-r from-amber-400 to-gold shadow-[0_0_8px_rgb(245_158_11/0.7)]" : ""
        }`}
        style={{
          width: `${pct}%`,
          background: gold ? undefined : (color ?? "linear-gradient(90deg, var(--color-accent-2), var(--color-accent))"),
        }}
      />
    </div>
  );
}
