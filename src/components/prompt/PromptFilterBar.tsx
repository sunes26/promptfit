"use client";

import { TOOL_LABEL, type PromptTool } from "@/components/content/prompt-links";
import { Checkbox } from "@/components/ui/Checkbox";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/components/ui/cn";
import { FILTER_TOOLS, type CategoryCount } from "./PromptFilters";

export interface PromptFilterBarProps {
  categories: readonly CategoryCount[];
  /** 도구로 거른 뒤 전체 개수 */
  total: number;
  activeCategory: string | null;
  onCategory: (category: string | null) => void;
  selectedTools: readonly string[];
  onToggleTool: (tool: PromptTool) => void;
  filtersActive: boolean;
  onReset: () => void;
}

/**
 * 4안 목록 위 필터 줄: 분류 칩(모든 화면) + 도구 체크박스(넓은 화면). 초기화는 체크박스 줄 아래 오른쪽에 둬서 체크박스가 밀리지 않게 한다.
 * 좁은 화면의 도구 필터는 "필터" 시트에 있다.
 */
export function PromptFilterBar({
  categories,
  total,
  activeCategory,
  onCategory,
  selectedTools,
  onToggleTool,
  filtersActive,
  onReset,
}: PromptFilterBarProps) {
  const showChips = categories.length > 1 || activeCategory !== null;
  return (
    <aside aria-label="필터" className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
      {showChips ? (
        <div
          role="group"
          aria-label="분류로 거르기"
          className="-mx-5 -my-1 flex gap-2 overflow-x-auto px-5 py-1 md:m-0 md:flex-wrap md:overflow-visible md:p-0"
        >
          <Chip selected={activeCategory === null} onClick={() => onCategory(null)} className="shrink-0">
            전체<span className={cn("ml-1.5 tabular-nums", activeCategory === null && "opacity-80")}>{total}</span>
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.name}
              selected={activeCategory === c.name}
              onClick={() => onCategory(c.name)}
              className="shrink-0"
            >
              {c.name}
              <span className={cn("ml-1.5 tabular-nums", activeCategory === c.name && "opacity-80")}>{c.count}</span>
            </Chip>
          ))}
        </div>
      ) : (
        <span />
      )}
      <div className="hidden shrink-0 flex-col items-end lg:flex">
        <fieldset className="flex items-center gap-4">
          <legend className="float-left mr-1 text-caption font-bold text-text-primary">도구</legend>
          {FILTER_TOOLS.map((tool) => (
            <Checkbox
              key={tool}
              id={`bar-tool-${tool}`}
              label={TOOL_LABEL[tool]}
              checked={selectedTools.includes(tool)}
              onChange={() => onToggleTool(tool)}
              density="compact"
            />
          ))}
        </fieldset>
        {filtersActive ? (
          <button type="button" onClick={onReset} className="link -mb-3 inline-flex min-h-11 items-center text-caption">
            필터 초기화
          </button>
        ) : null}
      </div>
    </aside>
  );
}
