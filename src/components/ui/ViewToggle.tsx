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
    <div role="group" aria-label="보기 방식" className="inline-flex rounded-full border border-border-default bg-bg-card p-0.5">
      {OPTIONS.map(({ value: option, label, Icon }) => {
        const on = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option)}
            className={clsx(
              "inline-flex min-h-11 min-w-[72px] items-center justify-center gap-1.5 rounded-full px-4 text-caption transition-colors",
              on ? "bg-bg-inverse font-semibold text-text-inverse" : "text-text-secondary hover:text-text-primary",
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
