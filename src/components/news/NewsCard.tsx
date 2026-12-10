import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { ImageCredit } from "@/components/news/ImageCredit";
import { NewsMediaView } from "@/components/news/media/NewsMediaView";
import { NewsBookmarkButton } from "@/components/news/week/BookmarkButton";
import { formatIssueNumber, newsItemPath } from "@/lib/news/paths";
import type { NewsItem } from "@/lib/news/schema";

export interface NewsCardProps {
  weekSlug: string;
  item: NewsItem;
  bookmarked: boolean;
  onToggleBookmark: (id: number) => void;
  /** 켜면 미디어·부제를 숨기고 불릿 3줄 요약만 보여 준다. */
  summaryOnly?: boolean;
  /** 첫 화면에 보이는 카드면 true: 미디어 이미지를 eager + high로 불러 LCP를 앞당긴다. */
  priority?: boolean;
}

export function NewsCard({
  weekSlug,
  item,
  bookmarked,
  onToggleBookmark,
  summaryOnly = false,
  priority = false,
}: NewsCardProps) {
  const issue = formatIssueNumber(item.id);
  return (
    <article
      data-testid="news-card"
      className="group/card relative flex h-full flex-col rounded-[20px] border border-border-strong bg-bg-card p-5 shadow-card transition-[border-color,box-shadow] hover:border-accent-border hover:shadow-popover focus-within:border-accent focus-within:shadow-popover"
    >
      <header className="flex items-center gap-2">
        <span className="rounded-full bg-accent-badge px-2 py-0.5 text-label font-bold text-accent-strong">
          #{issue}
        </span>
        <span className="relative z-10 ml-auto -mr-2 -mt-2">
          <NewsBookmarkButton
            pressed={bookmarked}
            title={item.title}
            onToggle={() => onToggleBookmark(item.id)}
          />
        </span>
      </header>
      {summaryOnly ? null : (
        <NewsMediaView media={item.media} size="card" className="mt-3" priority={priority} />
      )}
      <h3 className="mt-4 line-clamp-3 text-h4 font-bold text-text-primary">{item.title}</h3>
      {summaryOnly ? null : (
        <p className="mt-2 line-clamp-3 text-body-sm text-text-secondary">{item.subtitle}</p>
      )}
      <hr className="my-4 border-border-default" />
      <ul className="flex flex-1 flex-col gap-2">
        {item.bullets.map((bullet) => (
          <li key={bullet} className="flex gap-2 text-caption text-text-secondary">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
            <span className="min-w-0">{bullet}</span>
          </li>
        ))}
      </ul>
      <footer
        className={cn("mt-5 flex items-center justify-between gap-3 border-t border-border-default pt-4")}
      >
        <div className="flex min-w-0 flex-col text-label text-text-tertiary">
          <span className="truncate">출처: {item.source}</span>
          {summaryOnly ? null : <ImageCredit item={item} className="truncate" />}
        </div>
        <Link
          href={newsItemPath(weekSlug, item.id)}
          className="shrink-0 text-caption font-bold text-accent-strong after:absolute after:inset-0 after:rounded-[20px] after:content-[''] group-hover/card:underline focus-visible:outline-none"
        >
          상세 페이지 보기 <span aria-hidden="true">→</span>
          <span className="sr-only">: {item.title}</span>
        </Link>
      </footer>
    </article>
  );
}
