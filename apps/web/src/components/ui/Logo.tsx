export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M16 2 28 9v14l-12 7L4 23V9z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="2" />
      <path d="M16 6v5M16 21v5M6.5 16h4.5M21 16h4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
