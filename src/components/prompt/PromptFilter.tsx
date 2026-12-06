"use client";

import { SearchX, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { PromptTool } from "@/components/content/prompt-links";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ViewToggle, type ViewMode } from "@/components/ui/ViewToggle";
import dynamic from "next/dynamic";
import { PromptCard, type PromptItem } from "./PromptCard";
import { PromptFilterBar } from "./PromptFilterBar";
import type { CategoryCount } from "./PromptFilters";
import { PromptRequestCard } from "./PromptRequestCard";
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

/** 도구·분류 거르기 상태. 도구로 먼저 거른 뒤 분류 개수를 센다. */
function usePromptFilters(prompts: readonly PromptItem[]) {
  const [tools, setTools] = useState<readonly string[]>([]);
  const [category, setCategory] = useState<string | null>(null);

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

  return {
    tools,
    category,
    setCategory,
    categories,
    total: toolFiltered.length,
    visible,
    toggleTool,
    reset,
    filtersActive: tools.length > 0 || category !== null,
  };
}

interface ResultsHeaderProps {
  count: number;
  filtersActive: boolean;
  view: ViewMode;
  onOpenSheet: () => void;
}

/** "템플릿 N개" + 모바일 필터 버튼 + 보기 전환 */
function ResultsHeader({ count, filtersActive, view, onOpenSheet }: ResultsHeaderProps) {
  return (
    <div className="mt-6 flex items-center justify-between gap-3">
      <p role="status" aria-live="polite" className="text-body-sm text-text-secondary">
        템플릿 <span className="font-semibold tabular-nums text-text-primary">{count}</span>개
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="lg:hidden"
          leadingIcon={<SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />}
          onClick={onOpenSheet}
          aria-haspopup="dialog"
        >
          필터{filtersActive ? " 적용 중" : ""}
        </Button>
        <ViewToggle value={view} onChange={setViewMode} />
      </div>
    </div>
  );
}

interface PromptResultsProps {
  visible: readonly PromptItem[];
  openSlug: string | null;
  onReset: () => void;
}

/** 카드·줄 두 모양을 함께 그려 두고 data-prompt-view로 하나만 보인다. */
function PromptResults({ visible, openSlug, onReset }: PromptResultsProps) {
  if (visible.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          icon={SearchX}
          title="조건에 맞는 템플릿이 없어요"
          text="도구나 분류를 바꿔 보세요."
          action={<Button variant="secondary" onClick={onReset}>필터 지우기</Button>}
        />
      </div>
    );
  }
  return (
    <ul className="prompt-view mt-5">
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
      <li>
        <PromptRequestCard />
      </li>
    </ul>
  );
}

/** 필터(분류 칩·도구)·보기 전환·서랍을 묶은 /prompts 본문. 거르기는 모두 클라이언트에서 한다. */
export function PromptFilter({ prompts }: PromptFilterProps) {
  const filters = usePromptFilters(prompts);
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

  const filterProps = {
    selectedTools: filters.tools,
    onToggleTool: filters.toggleTool,
    categories: filters.categories,
    total: filters.total,
    activeCategory: filters.category,
    onCategory: filters.setCategory,
  };

  return (
    <div data-prompt-view={view}>
      <PromptFilterBar {...filterProps} filtersActive={filters.filtersActive} onReset={filters.reset} />
      <ResultsHeader
        count={filters.visible.length}
        filtersActive={filters.filtersActive}
        view={view}
        onOpenSheet={() => {
          setSheetMounted(true);
          setSheetOpen(true);
        }}
      />
      <h2 className="sr-only">템플릿 목록</h2>
      <PromptResults visible={filters.visible} openSlug={openSlug} onReset={filters.reset} />
      {sheetMounted ? (
        <MobileFilterSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          resultCount={filters.visible.length}
          {...filterProps}
        />
      ) : null}
      {lastShown ? <PromptDrawer prompt={lastShown} open={selected !== null} onClose={closePrompt} /> : null}
    </div>
  );
}
