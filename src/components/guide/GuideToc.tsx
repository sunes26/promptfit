"use client";

import { TocList, type TocItem } from "./TocList";
import { useTocTracking } from "./useTocTracking";

export interface GuideTocProps {
  headings: readonly TocItem[];
  /** 읽은 정도를 재는 글 요소의 id */
  articleId: string;
}

/**
 * 데스크톱 오른쪽 목차. 머리줄(68px) 아래에 붙어 따라오고,
 * 읽는 머리글과 읽은 정도를 보여 준다. 아래 광고는 이 밖에 있어 따라오지 않는다.
 */
export function GuideToc({ headings, articleId }: GuideTocProps) {
  const { activeId, percent } = useTocTracking(
    headings.map((h) => h.id),
    articleId,
  );
  if (headings.length === 0) return null;
  return (
    <div className="sticky top-[84px] z-10 bg-bg-page pb-2">
      <TocList items={headings} activeId={activeId} percent={percent} />
    </div>
  );
}
