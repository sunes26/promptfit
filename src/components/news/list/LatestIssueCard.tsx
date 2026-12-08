import Link from "next/link";
import { formatPublishedDate, newsWeekPath } from "@/lib/news";
import type { NewsWeek } from "@/lib/news/schema";
import { CoverIllustration } from "./CoverIllustration";

const PILL = "rounded-full px-3 py-1 text-label font-bold";

function Cover({ week, summary }: { week: NewsWeek; summary: string | undefined }) {
  return (
    <div className="relative flex h-[420px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#2a56d8] via-[#1c3fae] to-[#141f4a] p-5 text-text-inverse md:h-auto md:min-h-[440px] md:w-[384px] md:shrink-0 md:p-5">
      <CoverIllustration className="pointer-events-none absolute inset-x-0 top-12 h-[300px] w-full" />
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`${PILL} bg-white text-text-primary`}>AI TREND</span>
          <span className={`${PILL} bg-accent text-text-inverse`}>최신호</span>
        </div>
        <time dateTime={week.publishedAt} className={`${PILL} bg-black/30`}>
          {formatPublishedDate(week.publishedAt)}
        </time>
      </div>
      <div className="relative">
        <span className="inline-block rounded-full border border-white/50 px-2.5 py-0.5 text-label font-semibold">
          대표 소식
        </span>
        <p className="mt-3 text-[1.75rem] font-extrabold leading-[1.25] tracking-[-0.03em]">
          {week.shortLabel} AI뉴스
        </p>
        {summary ? <p className="mt-2 line-clamp-3 text-body-sm text-white/90">{summary}</p> : null}
      </div>
    </div>
  );
}

export function LatestIssueCard({ week }: { week: NewsWeek }) {
  const byId = new Map(week.items.map((item) => [item.id, item]));
  const headlines = week.headlineItemIds.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
  const rest = Math.max(week.items.length - headlines.length, 0);
  const featured = byId.get(week.featuredItemId);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[20px] border border-border-default shadow-card transition-shadow focus-within:shadow-popover hover:shadow-popover md:flex-row">
      <Cover week={week} summary={featured?.title} />
      <div className="flex flex-1 flex-col gap-5 overflow-hidden bg-gradient-to-br from-accent to-accent-strong p-6 text-text-inverse md:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-6 hidden items-end gap-4 md:flex">
          <span className="h-[120px] w-14 rounded-t-lg bg-white/10" />
          <span className="h-[180px] w-14 rounded-t-lg bg-white/10" />
          <span className="h-[240px] w-14 rounded-t-lg bg-white/10" />
        </div>
        <div className="relative">
          <p className="text-caption font-medium text-white/80">이번 주 주요 헤드라인</p>
          <ol className="mt-4 flex flex-col gap-3">
            {headlines.map((item, index) => (
              <li key={item.id} className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-caption font-bold text-accent"
                >
                  {index + 1}
                </span>
                <span className="min-w-0 line-clamp-2 text-body-sm font-semibold md:truncate md:text-body">{item.title}</span>
              </li>
            ))}
          </ol>
          {rest > 0 ? <p className="mt-4 text-caption text-white/80">+ 외 {rest}개 소식 더 수록됨</p> : null}
        </div>
        <div className="mt-auto flex flex-col items-stretch gap-3 md:flex-row md:items-center md:gap-4">
          <Link
            href={newsWeekPath(week.slug)}
            className="inline-flex h-12 items-center justify-center rounded-full bg-white px-6 text-body-sm font-bold text-accent outline-none after:absolute after:inset-0 after:content-[''] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-accent"
          >
            주간 전체소식 한눈에 보기 →
          </Link>
          <span className="text-center text-caption text-white/80">총 {week.items.length}개 소식</span>
        </div>
      </div>
    </article>
  );
}
