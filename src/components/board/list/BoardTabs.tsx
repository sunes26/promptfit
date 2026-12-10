"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/components/ui/cn";
import { BOARD_CATEGORIES, type BoardCategoryId, type BoardSort } from "@/lib/board/categories";
import { formatCount } from "@/lib/board/format";
import { boardListHref } from "@/lib/board/search-params";

type TabId = BoardCategoryId | "all";

const TABS: readonly { id: TabId; label: string }[] = [{ id: "all", label: "전체" }, ...BOARD_CATEGORIES];

interface BoardTabsProps {
  active: TabId;
  sort: BoardSort;
  /** 검색 중이면 검색어. 탭을 바꿔도 검색은 유지하고, 전체 글 수 대신 숫자를 숨긴다(결과 수와 헷갈리지 않게). */
  q?: string;
  counts: Readonly<Record<TabId, number>>;
}

/** 분류 탭. 링크로 이동하고(page는 1로), 정렬은 유지한다. 모바일은 가로 스크롤이며 선택 탭을 가운데로 맞춘다. */
export function BoardTabs({ active, sort, q, counts }: BoardTabsProps) {
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [active]);

  return (
    <nav
      ref={navRef}
      aria-label="게시판 분류"
      className="relative -mx-5 overflow-x-auto border-b border-border-default px-5 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex w-max gap-[22px] md:gap-7">
        {TABS.map((tab) => {
          const selected = tab.id === active;
          return (
            <li key={tab.id}>
              <Link
                href={boardListHref({ category: tab.id, sort, q })}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 py-[11px] text-[0.875rem] md:py-3 md:text-[0.9375rem]",
                  selected
                    ? "border-text-primary font-bold text-text-primary"
                    : "border-transparent font-medium text-text-secondary hover:text-text-primary",
                )}
              >
                {tab.label}
                {q ? null : (
                  <span
                    className={cn(
                      "hidden text-[0.75rem] font-medium md:inline",
                      selected ? "text-accent" : "text-text-tertiary",
                    )}
                  >
                    {formatCount(counts[tab.id])}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
