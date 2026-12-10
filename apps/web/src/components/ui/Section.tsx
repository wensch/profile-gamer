import type { ReactNode } from "react";

export function Section({
  code,
  title,
  subtitle,
  children,
  id,
  action,
}: {
  code: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  id?: string;
  action?: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 animate-rise">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="section-code">§{code}</div>
          <h2 className="mt-1 text-xl font-bold text-white sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
