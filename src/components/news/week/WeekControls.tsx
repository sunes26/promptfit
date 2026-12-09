"use client";

import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/components/ui/cn";

export type WeekViewMode = "card" | "briefing";

export interface WeekControlsProps {
  count: number;
  summaryOnly: boolean;
  onSummaryOnlyChange: (next: boolean) => void;
  view: WeekViewMode;
  onViewChange: (next: WeekViewMode) => void;
}

const VIEWS = [
  { value: "card", label: "카드 피드", Icon: LayoutGrid },
  { value: "briefing", label: "브리핑 리스트", Icon: List },
] as const;

export function WeekControls({ count, summaryOnly, onSummaryOnlyChange, view, onViewChange }: WeekControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-5">
      <h2 className="flex w-full items-center gap-2 text-body-sm md:w-auto font-bold text-text-primary">
        수록된 소식
        <span className="rounded-full bg-accent px-2 text-label font-bold text-text-inverse">
          {count}
          <span className="sr-only">개</span>
        </span>
      </h2>
      <div className="flex w-full items-center justify-between gap-2 md:w-auto md:justify-start">
        <button
          type="button"
          aria-pressed={summaryOnly}
          onClick={() => onSummaryOnlyChange(!summaryOnly)}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-caption md:px-4 transition-colors",
            summaryOnly
              ? "border-accent bg-accent-weak font-semibold text-accent-strong"
              : "border-border-strong bg-bg-card text-text-secondary hover:text-text-primary",
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-2.5 rounded-full border", summaryOnly ? "border-accent bg-accent" : "border-text-tertiary")}
          />
          3줄 요약만 보기
        </button>
        <div role="group" aria-label="보기 방식" className="inline-flex rounded-full bg-bg-surface p-0.5">
          {VIEWS.map(({ value, label, Icon }) => {
            const on = value === view;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() => onViewChange(value)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-caption transition-colors md:px-4",
                  on ? "bg-bg-card font-semibold text-text-primary shadow-card" : "text-text-secondary hover:text-text-primary",
                )}
              >
                <Icon aria-hidden="true" strokeWidth={1.75} className="size-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
