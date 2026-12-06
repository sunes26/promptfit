import type { ReactNode } from "react";

export function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className="my-6 list-none divide-y divide-border-default p-0 [counter-reset:step]">
      {children}
    </ol>
  );
}

export interface StepProps {
  title: string;
  children?: ReactNode;
}

export function Step({ title, children }: StepProps) {
  return (
    <li className="flex gap-4 py-5 [counter-increment:step] first:pt-0 last:pb-0">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-weak text-body-sm font-semibold text-accent-strong before:content-[counter(step)]"
      />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-body font-semibold text-text-primary">{title}</p>
        {children ? (
          <div className="mt-1 text-body-sm text-text-secondary [&_p]:m-0 [&_p]:text-body-sm [&_p]:text-text-secondary [&_p+p]:mt-2">
            {children}
          </div>
        ) : null}
      </div>
    </li>
  );
}
