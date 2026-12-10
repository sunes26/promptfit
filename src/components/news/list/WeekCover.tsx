import { cn } from "@/components/ui/cn";
import { formatPublishedDate } from "@/lib/news";
import type { NewsWeek } from "@/lib/news/schema";
import { CoverIllustration } from "./CoverIllustration";

const PILL = "rounded-full px-3 py-1 text-label font-bold";

export interface WeekCoverProps {
  week: NewsWeek;
  /** 켜면 '최신호' 배지를 붙인다(맨 위 긴 카드). */
  latest?: boolean;
  className?: string;
}

/** 주차 표지: 날짜, 대표 소식 제목, "N월 N주차 AI뉴스". 최신호 긴 카드와 아래 주차 카드가 함께 쓴다. */
export function WeekCover({ week, latest = false, className }: WeekCoverProps) {
  const summary = week.items.find((item) => item.id === week.featuredItemId)?.title;
  return (
    <div
      className={cn(
        "relative flex h-[420px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#2a56d8] via-[#1c3fae] to-[#141f4a] p-5 text-text-inverse",
        className,
      )}
    >
      <CoverIllustration className="pointer-events-none absolute inset-x-0 top-12 h-[300px] w-full" />
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`${PILL} bg-white text-text-primary`}>AI TREND</span>
          {latest ? <span className={`${PILL} bg-accent text-text-inverse`}>최신호</span> : null}
        </div>
        <time dateTime={week.publishedAt} className={`${PILL} bg-black/30`}>
          {formatPublishedDate(week.publishedAt)}
        </time>
      </div>
      <div className="relative">
        <span className="inline-block rounded-full border border-white/50 px-2.5 py-0.5 text-label font-semibold">
          대표 소식
        </span>
        <p className="mt-3 text-[1.75rem] font-extrabold leading-[1.25] tracking-[-0.03em]">{week.shortLabel} AI뉴스</p>
        {summary ? <p className="mt-2 line-clamp-3 text-body-sm text-white/90">{summary}</p> : null}
      </div>
    </div>
  );
}
