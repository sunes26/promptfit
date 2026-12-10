import Link from "next/link";
import { NewsBookmarkButton } from "@/components/news/week/BookmarkButton";
import { formatIssueNumber, newsItemPath } from "@/lib/news/paths";
import type { NewsItem } from "@/lib/news/schema";

export interface BriefingListProps {
  weekSlug: string;
  items: readonly NewsItem[];
  bookmarkedIds: ReadonlySet<number>;
  onToggleBookmark: (id: number) => void;
  summaryOnly?: boolean;
}

export function BriefingList({
  weekSlug,
  items,
  bookmarkedIds,
  onToggleBookmark,
  summaryOnly = false,
}: BriefingListProps) {
  return (
    <ol
      data-testid="briefing-list"
      className="divide-y divide-border-default rounded-card border border-border-strong bg-bg-card"
    >
      {items.map((item) => (
        <li
          key={item.id}
          className="group/row relative flex items-start gap-3 p-4 transition-colors hover:bg-bg-surface focus-within:bg-bg-surface md:gap-4 md:p-5"
        >
          <span className="mt-1 shrink-0 rounded-full bg-accent-badge px-2 py-0.5 text-label font-bold text-accent-strong">
            #{formatIssueNumber(item.id)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-h4 font-bold text-text-primary">
              <Link
                href={newsItemPath(weekSlug, item.id)}
                className="after:absolute after:inset-0 after:content-[''] group-hover/row:text-accent-strong"
              >
                {item.title}
              </Link>
            </h3>
            {summaryOnly ? (
              <ul className="mt-2 flex flex-col gap-1">
                {item.bullets.map((b) => (
                  <li key={b} className="flex gap-2 text-caption text-text-secondary">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-body-sm text-text-secondary">{item.subtitle}</p>
            )}
            <p className="mt-2 text-label text-text-tertiary">출처: {item.source}</p>
          </div>
          <div className="relative z-10 flex shrink-0 items-center gap-1">
            <span
              aria-hidden="true"
              className="hidden text-caption font-bold text-accent-strong group-hover/row:underline md:inline"
            >
              상세 페이지 보기 →
            </span>
            <NewsBookmarkButton
              pressed={bookmarkedIds.has(item.id)}
              title={item.title}
              onToggle={() => onToggleBookmark(item.id)}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
