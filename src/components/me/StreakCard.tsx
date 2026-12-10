import { Flame } from "lucide-react";
import { recentDays, streakOf } from "@/lib/progress/activity";

const RECENT = 14;

/** 연속 상태에 맞는 한 줄 안내. */
export function streakMessage(current: number, studiedToday: boolean, hasHistory: boolean): string {
  if (studiedToday) return `오늘도 배웠어요. 내일 오면 ${current + 1}일째예요.`;
  if (current > 0) return `오늘 한 강의만 들으면 ${current + 1}일로 이어져요.`;
  if (hasHistory) return "오늘 한 강의를 들으면 연속 1일째가 다시 시작돼요.";
  return "강의를 하나 열면 연속 1일째가 시작돼요.";
}

/** "2026-12-08" → "12월 8일" */
function spokenDay(day: string): string {
  const [, m, d] = day.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

export interface StreakCardProps {
  /** 학습한 날(한국 날짜) */
  days: readonly string[];
  /** 오늘(한국 날짜) */
  today: string;
}

export function StreakCard({ days, today }: StreakCardProps) {
  const { current, longest, studiedToday } = streakOf(days, today);
  const cells = recentDays(days, today, RECENT);
  const urgent = !studiedToday && current > 0;

  return (
    <div className="flex flex-col gap-5 rounded-card border border-border-default bg-bg-card px-5 py-5 md:flex-row md:items-center md:justify-between md:gap-8 md:px-7 md:py-6">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-weak text-accent md:size-14">
          <Flame aria-hidden="true" strokeWidth={2} className="size-[22px] md:size-[26px]" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-label text-text-secondary">연속 학습</p>
          <p className="flex items-baseline gap-2.5">
            <span className="text-[1.75rem] font-black leading-none text-accent md:text-[2.125rem]">{current}일</span>
            <span className="text-label text-text-secondary">최장 {longest}일</span>
          </p>
          <p className={`text-body-sm ${urgent ? "text-accent" : "text-text-secondary"}`}>
            {streakMessage(current, studiedToday, days.length > 0)}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-caption text-text-secondary">최근 {RECENT}일</p>
        <ol aria-label={`최근 ${RECENT}일 학습 기록`} className="flex gap-1 md:gap-1.5">
          {cells.map((cell) => (
            <li key={cell.day} className="flex flex-col items-center gap-1">
              <span
                aria-hidden="true"
                className={`size-[18px] rounded-[5px] md:size-6 md:rounded-md ${
                  cell.active ? "bg-accent" : "bg-bg-surface"
                } ${cell.isToday ? "ring-2 ring-inset ring-accent" : ""}`}
              />
              <span
                aria-hidden="true"
                className={`whitespace-nowrap text-[0.6875rem] leading-none ${cell.isToday ? "text-accent" : "text-text-secondary"} ${
                  cell.isToday ? "" : "max-md:invisible"
                }`}
              >
                {cell.isToday ? "오늘" : Number(cell.day.slice(8))}
              </span>
              <span className="sr-only">
                {cell.isToday ? "오늘" : spokenDay(cell.day)} {cell.active ? "배움" : "쉼"}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
