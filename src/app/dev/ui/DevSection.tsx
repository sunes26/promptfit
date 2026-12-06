import type { ReactNode } from "react";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-border-default py-12">
      <h2 id={id} className="mb-8 text-h2 font-bold text-text-primary">
        {title}
      </h2>
      <div className="flex flex-col gap-10">{children}</div>
    </section>
  );
}

export function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-label font-bold text-text-primary">{title}</h3>
      {children}
    </div>
  );
}

export function TypeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 md:flex-row md:items-center md:gap-[30px]">
      <span className="w-[150px] shrink-0 text-label text-text-secondary">{label}</span>
      {children}
    </li>
  );
}
