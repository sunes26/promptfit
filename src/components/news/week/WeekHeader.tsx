import Link from "next/link";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Container } from "@/components/layout/Container";
import { NEWS_BASE_PATH, formatPublishedDate, formatPublishedDateWithWeekday } from "@/lib/news";
import type { NewsWeek } from "@/lib/news/schema";

export function WeekHeader({ week }: { week: NewsWeek }) {
  return (
    <Container as="header" className="pb-8 pt-6 md:pb-10 md:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={NEWS_BASE_PATH}
          className="inline-flex min-h-11 items-center gap-1 rounded-full bg-bg-surface px-4 text-caption font-semibold text-text-secondary hover:text-text-primary"
        >
          <span aria-hidden="true">‹</span> 주차 목록으로 돌아가기
        </Link>
        <Breadcrumb items={[{ label: "최신소식", href: NEWS_BASE_PATH }, { label: week.shortLabel }]} />
      </div>
      <p className="mt-6 inline-block rounded-full bg-accent-badge px-3 py-1 text-caption font-bold text-accent-strong">
        {week.label}
      </p>
      <h1 className="mt-3 text-h2 font-bold text-text-primary md:text-h1">{week.shortLabel} 전체소식 한눈에 보기</h1>
      <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <p className="text-body-lg text-text-secondary">{week.title}</p>
        <div className="flex shrink-0 flex-col gap-1 text-caption text-text-secondary md:items-end">
          <p>
            발행일: <time dateTime={week.publishedAt}>{formatPublishedDateWithWeekday(week.publishedAt)}</time> · 총 {week.items.length}개 소식 · 완독 예상{" "}
            {week.readMinutes}분
          </p>
          <p>
            수집 기간: <time dateTime={week.period.start}>{formatPublishedDate(week.period.start)}</time> ~{" "}
            <time dateTime={week.period.end}>{formatPublishedDate(week.period.end)}</time>
          </p>
        </div>
      </div>
    </Container>
  );
}
