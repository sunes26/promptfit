import { Container } from "@/components/layout/Container";
import { formatPublishedDate } from "@/lib/news";
import type { NewsWeek } from "@/lib/news/schema";

export function NewsNoticeBar({ week }: { week: NewsWeek }) {
  return (
    <div className="border-y border-border-default bg-bg-page md:bg-transparent">
      <Container className="py-3 md:py-3.5">
        <div className="flex flex-col gap-2 rounded-card bg-bg-surface p-4 md:flex-row md:items-center md:gap-3 md:rounded-none md:bg-transparent md:p-0">
          <span className="w-fit shrink-0 rounded-[4px] bg-accent px-2 py-0.5 text-label font-bold tracking-wide text-text-inverse">
            NOTICE
          </span>
          <p className="text-caption font-medium text-text-primary md:flex-1 md:text-body-sm">
            『{week.label} 주간 AI 뉴스레터』 {week.items.length}건의 핵심 소식이 새로 발행되었어요.
          </p>
          <time dateTime={week.publishedAt} className="text-caption text-text-tertiary">
            {formatPublishedDate(week.publishedAt)}
          </time>
        </div>
      </Container>
    </div>
  );
}
