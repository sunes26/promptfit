"use client";

import { LayoutGrid, List } from "lucide-react";
import clsx from "clsx";

export type ViewMode = "card" | "list";

export interface ViewToggleProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

const OPTIONS = [
  { value: "card", label: "카드", Icon: LayoutGrid },
  { value: "list", label: "목록", Icon: List },
] as const;

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div role="group" aria-label="보기 방식" className="inline-flex rounded-control border border-border-default bg-bg-card p-0.5">
      {OPTIONS.map(({ value: option, label, Icon }) => {
        const on = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option)}
            className={clsx(
              "inline-flex min-h-11 min-w-[72px] items-center justify-center gap-1.5 rounded-[4px] px-3 text-caption",
              on ? "bg-accent-weak font-semibold text-accent" : "text-text-secondary hover:text-text-primary",
            )}
          >
            <Icon aria-hidden="true" strokeWidth={1.75} className="size-4" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
