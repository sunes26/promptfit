import { ImageCredit } from "@/components/news/ImageCredit";
import { formatIssueNumber, formatPublishedDate } from "@/lib/news";
import type { NewsItem, NewsWeek } from "@/lib/news";

interface NewsDetailHeaderProps {
  week: NewsWeek;
  item: NewsItem;
}

export function NewsDetailHeader({ week, item }: NewsDetailHeaderProps) {
  return (
    <header className="flex flex-col items-start gap-3.5 md:gap-5">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <span className="rounded-full bg-accent px-2.5 py-1 text-[0.7188rem] font-bold leading-[1.4] text-text-inverse md:bg-accent-weak md:px-3 md:py-[5px] md:text-label md:tracking-[0.04em] md:text-accent-strong">
          ISSUE #{formatIssueNumber(item.id)}
        </span>
        <span className="text-[0.75rem] font-medium text-text-secondary md:text-[0.8438rem]">
          {week.label}
        </span>
      </div>
      <h1 className="text-[1.625rem] font-bold leading-[1.3] tracking-[-0.02em] md:tracking-[-0.03em] text-text-primary md:text-[2.125rem]">
        {item.title}
      </h1>
      <p className="text-body-sm leading-[1.6] text-text-secondary md:text-body-lg md:leading-[1.55]">
        {item.subtitle}
      </p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.7812rem] font-medium text-text-secondary md:text-[0.8438rem]">
        <span>
          출처: {item.source} · 발행일 <time dateTime={week.publishedAt}>{formatPublishedDate(week.publishedAt)}</time>
        </span>
        <ImageCredit item={item} />
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`원문 보기: ${item.source} (새 창에서 열려요)`}
          className="font-semibold text-accent-strong underline-offset-2 hover:underline"
        >
          원문 보기 <span aria-hidden="true">↗</span>
        </a>
      </p>
    </header>
  );
}
