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
    <section id={id} className="scroll-mt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-4">
          <span aria-hidden className="font-display text-outline text-6xl leading-[0.8] font-black sm:text-7xl">
            {code}
          </span>
          <div>
            <h2 className="font-display text-2xl leading-tight font-bold text-white sm:text-3xl">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-mute">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
