"use client";

import { useState } from "react";
import { Container } from "@/components/layout/Container";
import { BriefingList } from "@/components/news/week/BriefingList";
import { NewsCardGrid } from "@/components/news/week/NewsCardGrid";
import { WeekControls, type WeekViewMode } from "@/components/news/week/WeekControls";
import type { NewsItem } from "@/lib/news/schema";

/** Figma 초기 상태: #01, #03만 북마크됨. 로컬 state라 새로고침하면 되돌아온다(저장 없음). */
export const INITIAL_BOOKMARKED_IDS: readonly number[] = [1, 3];

export interface WeekFeedProps {
  weekSlug: string;
  items: readonly NewsItem[];
}

export function WeekFeed({ weekSlug, items }: WeekFeedProps) {
  const [summaryOnly, setSummaryOnly] = useState(false);
  const [view, setView] = useState<WeekViewMode>("card");
  const [bookmarkedIds, setBookmarkedIds] = useState<ReadonlySet<number>>(() => new Set(INITIAL_BOOKMARKED_IDS));

  function toggleBookmark(id: number): void {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <div className="border-y border-border-default">
        <Container>
          <WeekControls
            count={items.length}
            summaryOnly={summaryOnly}
            onSummaryOnlyChange={setSummaryOnly}
            view={view}
            onViewChange={setView}
          />
        </Container>
      </div>
      <Container className="py-8 md:py-10">
        {view === "card" ? (
          <NewsCardGrid
            weekSlug={weekSlug}
            items={items}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={toggleBookmark}
            summaryOnly={summaryOnly}
          />
        ) : (
          <BriefingList
            weekSlug={weekSlug}
            items={items}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={toggleBookmark}
            summaryOnly={summaryOnly}
          />
        )}
      </Container>
    </>
  );
}
