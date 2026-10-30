"use client";

import { SearchX, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { PromptTool } from "@/components/content/prompt-links";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { ViewToggle, type ViewMode } from "@/components/ui/ViewToggle";
import dynamic from "next/dynamic";
import { PromptCard, type PromptItem } from "./PromptCard";
import { PromptFilters, type CategoryCount } from "./PromptFilters";
import { PromptRow } from "./PromptRow";
import {
  closePrompt,
  getParamServerSnapshot,
  getParamSnapshot,
  getViewServerSnapshot,
  getViewSnapshot,
  openPrompt,
  setViewMode,
  subscribe,
  syncViewRoot,
} from "./promptBrowserStore";

// 서랍(빈칸 채우기 포함)과 모바일 필터 시트는 열 때 내려받는다.
const PromptDrawer = dynamic(() => import("./PromptDrawer").then((m) => m.PromptDrawer), { ssr: false });
const MobileFilterSheet = dynamic(() => import("./MobileFilterSheet").then((m) => m.MobileFilterSheet), {
  ssr: false,
});

export interface PromptFilterProps {
  prompts: readonly PromptItem[];
}

function matchesTools(prompt: PromptItem, tools: readonly string[]): boolean {
  return tools.length === 0 || prompt.tools.some((t) => tools.includes(t));
}

function countCategories(prompts: readonly PromptItem[]): CategoryCount[] {
  const counts = prompts.reduce<ReadonlyMap<string, number>>(
    (acc, p) => new Map(acc).set(p.category, (acc.get(p.category) ?? 0) + 1),
    new Map(),
  );
  return [...counts].map(([name, count]) => ({ name, count }));
}

/** 필터(도구·분류)·보기 전환·서랍을 묶은 /prompts 본문. 거르기는 모두 클라이언트에서 한다. */
export function PromptFilter({ prompts }: PromptFilterProps) {
  const [tools, setTools] = useState<readonly string[]>([]);
  const [category, setCategory] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMounted, setSheetMounted] = useState(false);
  const [lastShown, setLastShown] = useState<PromptItem | null>(null);

  const view = useSyncExternalStore<ViewMode>(subscribe, getViewSnapshot, getViewServerSnapshot);
  const openSlug = useSyncExternalStore<string | null>(subscribe, getParamSnapshot, getParamServerSnapshot);

  // 서버가 그린 바깥 표시(data-prompt-root)도 지금 보기 방식과 맞춘다(다른 탭에서 바꾼 경우 포함).
  useEffect(() => syncViewRoot(view), [view]);

  const selected = useMemo(() => prompts.find((p) => p.slug === openSlug) ?? null, [prompts, openSlug]);
  // 서랍이 닫히는 동안에도 내용이 남도록 마지막 템플릿을 기억한다(렌더 중 상태 맞추기).
  if (selected && selected !== lastShown) setLastShown(selected);

  const toolFiltered = useMemo(() => prompts.filter((p) => matchesTools(p, tools)), [prompts, tools]);
  const categories = useMemo(() => countCategories(toolFiltered), [toolFiltered]);
  const visible = useMemo(
    () => (category === null ? toolFiltered : toolFiltered.filter((p) => p.category === category)),
    [toolFiltered, category],
  );

  const toggleTool = useCallback((tool: PromptTool) => {
    setTools((prev) => (prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]));
  }, []);
  const reset = useCallback(() => {
    setTools([]);
    setCategory(null);
  }, []);

  const filterProps = {
    selectedTools: tools,
    onToggleTool: toggleTool,
    categories,
    total: toolFiltered.length,
    activeCategory: category,
    onCategory: setCategory,
  };
  const filtersActive = tools.length > 0 || category !== null;

  return (
    <div data-prompt-view={view} className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="필터" className="hidden lg:block">
        <div className="mb-4 flex min-h-11 items-center justify-between border-b border-border-default">
          <h2 className="text-body-sm font-semibold text-text-primary">필터</h2>
          {filtersActive ? (
            <button type="button" onClick={reset} className="link inline-flex min-h-11 items-center text-caption">
              필터 초기화
            </button>
          ) : null}
        </div>
        <PromptFilters idPrefix="side" {...filterProps} />
      </aside>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="text-body-sm text-text-secondary">
            템플릿 <span className="font-semibold tabular-nums text-text-primary">{visible.length}</span>개
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="lg:hidden"
              leadingIcon={<SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />}
              onClick={() => {
                setSheetMounted(true);
                setSheetOpen(true);
              }}
              aria-haspopup="dialog"
            >
              필터{filtersActive ? " 적용 중" : ""}
            </Button>
            <ViewToggle value={view} onChange={setViewMode} />
          </div>
        </div>

        {categories.length > 1 || category !== null ? (
          <div
            role="group"
            aria-label="분류로 거르기"
            className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
          >
            <Chip selected={category === null} onClick={() => setCategory(null)} className="shrink-0">
              전체<span className="ml-1.5 tabular-nums opacity-80">{toolFiltered.length}</span>
            </Chip>
            {categories.map((c) => (
              <Chip key={c.name} selected={category === c.name} onClick={() => setCategory(c.name)} className="shrink-0">
                {c.name}
                <span className="ml-1.5 tabular-nums opacity-80">{c.count}</span>
              </Chip>
            ))}
          </div>
        ) : null}

        <p className="mt-4 text-body-sm text-text-secondary">빈칸만 채워서 붙여 넣으면 돼요</p>

        <h2 className="sr-only">템플릿 목록</h2>
        {visible.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={SearchX}
              title="조건에 맞는 템플릿이 없어요"
              text="도구나 분류를 바꿔 보세요."
              action={<Button variant="secondary" onClick={reset}>필터 지우기</Button>}
            />
          </div>
        ) : (
          <ul className="prompt-view mt-6">
            {visible.map((p) => (
              <li key={p.id}>
                <div className="pv-card h-full">
                  <PromptCard prompt={p} onOpen={openPrompt} selected={p.slug === openSlug} />
                </div>
                <div className="pv-row">
                  <PromptRow prompt={p} onOpen={openPrompt} selected={p.slug === openSlug} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {sheetMounted ? (
        <MobileFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        resultCount={visible.length}
        {...filterProps}
        />
      ) : null}
      {lastShown ? <PromptDrawer prompt={lastShown} open={selected !== null} onClose={closePrompt} /> : null}
    </div>
  );
}
