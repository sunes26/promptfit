import Link from "next/link";
import { newsWeekPath } from "@/lib/news";
import type { NewsWeek } from "@/lib/news/schema";
import { WeekCover } from "./WeekCover";

/** 최신호를 포함한 모든 주차를 카드로 늘어놓는다(받은 순서 = 최신순). */
export function WeekCardGrid({ weeks }: { weeks: readonly NewsWeek[] }) {
  return (
    <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {weeks.map((week) => (
        <li key={week.slug}>
          <article
            data-testid="week-card"
            className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-border-default bg-bg-card shadow-card transition-shadow focus-within:shadow-popover hover:shadow-popover"
          >
            <WeekCover week={week} className="md:h-[440px]" />
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <span className="text-label text-text-secondary">총 {week.items.length}개 소식</span>
              <Link
                href={newsWeekPath(week.slug)}
                className="text-caption font-bold text-accent-strong after:absolute after:inset-0 after:rounded-[24px] after:content-[''] group-hover:underline focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
              >
                전체소식 한눈에 보기 <span aria-hidden="true">→</span>
                <span className="sr-only">: {week.shortLabel}</span>
              </Link>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
