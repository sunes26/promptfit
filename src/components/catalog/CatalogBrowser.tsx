"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search, SearchX } from "lucide-react";
import { AdSlot } from "@/components/ui/AdSlot";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/components/ui/cn";
import { isEnabled } from "@/lib/flags";
import {
  filterCatalog,
  sortCatalog,
  type CatalogCardData,
  type CatalogSort,
} from "@/lib/catalog/view";
import { CatalogCard, type CatalogCardCopy } from "./CatalogCard";
import { CatalogDrawer } from "./CatalogDrawer";
import { CatalogFilters, type FilterGroup, type SortOption } from "./CatalogFilters";

export const PAGE_SIZE = 10;
/** 광고는 이 순서의 카드 다음 줄에 넣는다 */
const AD_AFTER = 4;

export interface CatalogBrowserProps {
  /** 제목·설명(서버에서 그림). 오른쪽에 검색창이 붙는다 */
  heading: ReactNode;
  /** 분류 칩과 목록 사이(도움말, 모음 영역) */
  middle?: ReactNode;
  items: readonly CatalogCardData[];
  groups: readonly FilterGroup[];
  sorts: readonly SortOption[];
  search: { id: string; label: string; placeholder: string };
  copy: CatalogCardCopy;
  /** 있으면 카드를 눌러 오른쪽 상세 서랍을 연다. 값은 서랍 머리줄 앞부분(예: 스킬) */
  detailLabel?: string;
  /** 상세 탭 출처 줄 대신 보여 줄 한 줄 */
  detailNote?: string;
}

type Selected = Record<string, readonly string[]>;

/** 검색·분류 칩·체크박스·정렬·쪽 나누기를 브라우저에서 처리하는 MCP·스킬 목록. */
export function CatalogBrowser({
  heading,
  middle,
  items,
  groups,
  sorts,
  search,
  copy,
  detailLabel,
  detailNote,
}: CatalogBrowserProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected>({});
  const [sort, setSort] = useState<CatalogSort>(sorts[0]?.value ?? "popular");
  const [page, setPage] = useState(1);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [lastSlug, setLastSlug] = useState<string | null>(null);
  const openDetail = (slug: string) => {
    setOpenSlug(slug);
    setLastSlug(slug);
  };
  const detailItem = items.find((i) => i.slug === lastSlug) ?? null;

  const visible = useMemo(
    () => sortCatalog(filterCatalog(items, { category: null, query, facets: selected }), sort),
    [items, query, selected, sort],
  );
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageItems = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const showAd = isEnabled("ADS") && pageItems.length > AD_AFTER;

  // 조건이 바뀌면 첫 쪽으로 돌아간다
  const change = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };
  const toggle = (group: string, value: string) => {
    setSelected((prev) => {
      const have = prev[group] ?? [];
      const next = have.includes(value) ? have.filter((v) => v !== value) : [...have, value];
      return { ...prev, [group]: next };
    });
    setPage(1);
  };
  const reset = () => {
    setSelected({});
    setQuery("");
    setSort(sorts[0]?.value ?? "popular");
    setPage(1);
  };

  const sortLabel = sorts.find((s) => s.value === sort)?.label ?? "";
  const filters = (prefix: string) => (
    <CatalogFilters
      idPrefix={prefix}
      groups={groups}
      selected={selected}
      onToggle={toggle}
      sorts={sorts}
      sort={sort}
      onSort={change(setSort)}
      onReset={reset}
    />
  );

  return (
    <>
      <div className="mt-4 max-w-prose">{heading}</div>
      {/* 4안 템플릿 목록(33:315)처럼 제목 아래 넓은 검색창 */}
      <div role="search" className="mt-7">
        <label htmlFor={search.id} className="sr-only">
          {search.label}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute left-[22px] top-1/2 size-[18px] -translate-y-1/2 text-text-secondary"
          />
          <input
            id={search.id}
            type="search"
            value={query}
            onChange={(e) => change(setQuery)(e.target.value)}
            placeholder={search.placeholder}
            className="min-h-13 w-full appearance-none rounded-card border border-border-input bg-bg-card pl-[52px] pr-[22px] text-body-sm text-text-primary placeholder:text-text-placeholder focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      </div>


      {middle ? <div className="mt-8 border-t border-border-default pt-8">{middle}</div> : null}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden md:block" aria-label="필터">
          {filters("desk")}
        </aside>
        <details className="rounded-card border border-border-default bg-bg-card px-4 md:hidden">
          <summary className="flex min-h-11 cursor-pointer items-center text-body-sm font-bold text-text-primary">
            필터·정렬
          </summary>
          {filters("mobile")}
        </details>

        <div>
          <div className="flex items-center justify-between text-body-sm text-text-secondary">
            <p aria-live="polite">
              전체 · {sortLabel} · {visible.length}개
            </p>
            {visible.length > 0 ? (
              <p className="tabular-nums">
                {(current - 1) * PAGE_SIZE + 1}–{(current - 1) * PAGE_SIZE + pageItems.length}
              </p>
            ) : null}
          </div>

          {visible.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={SearchX}
                title="조건에 맞는 항목이 없어요"
                text="검색어를 줄이거나 필터를 풀어 보세요."
                action={
                  <button type="button" onClick={reset} className="link min-h-11 text-body-sm">
                    필터 초기화
                  </button>
                }
              />
            </div>
          ) : (
            <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2 lg:gap-6">
              {pageItems.map((item, i) => (
                <CardSlot key={item.slug} withAd={showAd && i === AD_AFTER - 1}>
                  <CatalogCard item={item} copy={copy} onOpen={detailLabel ? openDetail : undefined} selected={openSlug === item.slug} />
                </CardSlot>
              ))}
            </ul>
          )}

          {totalPages > 1 ? (
            <PageButtons page={current} totalPages={totalPages} onPage={setPage} />
          ) : null}
        </div>
      </div>
      {detailLabel ? (
        <CatalogDrawer item={detailItem} open={openSlug !== null} onClose={() => setOpenSlug(null)} kindLabel={detailLabel} tagsLabel={copy.tagsLabel} onSelect={openDetail} detailNote={detailNote} />
      ) : null}
    </>
  );
}

function CardSlot({ withAd, children }: { withAd: boolean; children: ReactNode }) {
  return (
    <>
      <li>{children}</li>
      {withAd ? (
        <li className="lg:col-span-2">
          <AdSlot size="leaderboard" className="mx-auto my-0" />
        </li>
      ) : null}
    </>
  );
}

// 공용 Pagination(ui)과 같은 모양: 모서리 12, 현재 쪽은 잉크 채움
const PAGE_CELL = "grid size-11 place-items-center rounded-button text-body-sm font-medium transition-colors";

function PageButtons({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  const go = (p: number) => {
    onPage(p);
    document.getElementById("main")?.scrollIntoView({ block: "start" });
  };
  const arrow = (dir: "prev" | "next") => {
    const prev = dir === "prev";
    const Icon = prev ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={prev ? "이전 페이지" : "다음 페이지"}
        disabled={prev ? page <= 1 : page >= totalPages}
        onClick={() => go(prev ? page - 1 : page + 1)}
        className={cn(PAGE_CELL, "text-text-secondary hover:bg-bg-surface disabled:text-border-strong")}
      >
        <Icon aria-hidden="true" strokeWidth={1.75} className="size-5" />
      </button>
    );
  };
  return (
    <nav aria-label="페이지 이동" className="mt-8">
      {/* 휴대폰: 쪽 번호가 많으면 화면을 넘치므로 "3 / 9"로 줄여 보여 준다 */}
      <div className="flex items-center gap-3 sm:hidden">
        {arrow("prev")}
        <p className="text-body-sm font-medium text-text-secondary">
          <span className="font-bold text-text-primary">{page}</span> / {totalPages}
        </p>
        {arrow("next")}
      </div>
      <ul className="hidden items-center gap-1 sm:flex">
        <li>{arrow("prev")}</li>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
          <li key={p}>
            <button
              type="button"
              aria-label={`${p}페이지`}
              aria-current={p === page ? "page" : undefined}
              onClick={() => go(p)}
              className={cn(
                PAGE_CELL,
                p === page ? "bg-bg-inverse font-bold text-text-inverse" : "text-text-secondary hover:bg-bg-surface",
              )}
            >
              {p}
            </button>
          </li>
        ))}
        <li>{arrow("next")}</li>
      </ul>
    </nav>
  );
}
