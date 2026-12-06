"use client";

import { TOOL_LABEL, type PromptTool } from "@/components/content/prompt-links";
import { Checkbox } from "@/components/ui/Checkbox";
import { cn } from "@/components/ui/cn";

export const FILTER_TOOLS: readonly PromptTool[] = ["chatgpt", "claude", "gemini"];

export interface CategoryCount {
  name: string;
  count: number;
}

export interface PromptFiltersProps {
  idPrefix: string;
  selectedTools: readonly string[];
  onToggleTool: (tool: PromptTool) => void;
  categories: readonly CategoryCount[];
  total: number;
  /** null이면 전체 */
  activeCategory: string | null;
  onCategory: (category: string | null) => void;
}

/** 도구 체크박스 + 분류 목록(개수). 데스크톱 사이드바와 모바일 시트가 같이 쓴다. */
export function PromptFilters({
  idPrefix,
  selectedTools,
  onToggleTool,
  categories,
  total,
  activeCategory,
  onCategory,
}: PromptFiltersProps) {
  const rows: { name: string | null; count: number }[] = [
    { name: null, count: total },
    ...categories.map((c) => ({ name: c.name, count: c.count })),
  ];
  return (
    <div className="flex flex-col gap-6">
      <fieldset>
        <legend className="text-label font-semibold text-text-primary">도구</legend>
        <div className="mt-1 flex flex-col">
          {FILTER_TOOLS.map((tool) => (
            <Checkbox
              key={tool}
              id={`${idPrefix}-tool-${tool}`}
              label={TOOL_LABEL[tool]}
              checked={selectedTools.includes(tool)}
              onChange={() => onToggleTool(tool)}
            />
          ))}
        </div>
      </fieldset>
      <section aria-labelledby={`${idPrefix}-cat`}>
        <h3 id={`${idPrefix}-cat`} className="text-label font-semibold text-text-primary">
          분류
        </h3>
        <ul className="mt-1 flex flex-col">
          {rows.map((row) => {
            const on = row.name === activeCategory;
            return (
              <li key={row.name ?? "__all__"}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onCategory(row.name)}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between rounded-control px-3 text-left text-body-sm",
                    on ? "bg-accent-weak font-semibold text-accent-strong" : "text-text-primary hover:bg-bg-surface",
                  )}
                >
                  <span>{row.name ?? "전체"}</span>
                  <span className="tabular-nums text-text-secondary">{row.count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
