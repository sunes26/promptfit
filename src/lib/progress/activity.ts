import type { ProgressState } from "./types";

/*
 * 연속 학습 계산. 날짜는 항상 한국 시간(UTC+9, 서머타임 없음) 기준 "YYYY-MM-DD"로 다룬다.
 * 브라우저 시간대 설정과 무관하게 같은 날로 묶이도록 Intl 대신 고정 오프셋을 쓴다.
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 저장해 두는 학습한 날의 최대 개수. 넘치면 오래된 날부터 버린다. */
export const MAX_ACTIVE_DAYS = 400;

export function isDayKey(v: unknown): v is string {
  if (typeof v !== "string" || !DAY_RE.test(v)) return false;
  return dayToTime(v) !== null;
}

function dayToTime(day: string): number | null {
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time)) return null;
  // 2026-02-31처럼 다음 달로 넘어가는 값은 거른다.
  return new Date(time).toISOString().slice(0, 10) === day ? time : null;
}

/** 시각(ISO 문자열·Date)을 한국 날짜 "YYYY-MM-DD"로. 읽을 수 없으면 null. */
export function kstDay(at: string | Date): string | null {
  const time = typeof at === "string" ? Date.parse(at) : at.getTime();
  if (Number.isNaN(time)) return null;
  return new Date(time + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** day에서 n일 뒤(음수면 앞) 날짜. */
export function shiftDay(day: string, n: number): string {
  const time = dayToTime(day);
  if (time === null) return day;
  return new Date(time + n * DAY_MS).toISOString().slice(0, 10);
}

/** 날짜 목록에 하루를 더한다. 이미 있으면 같은 배열을 돌려준다. 정렬·중복 제거·상한을 지킨다. */
export function addActiveDay(days: readonly string[] | undefined, day: string): readonly string[] {
  const list = days ?? [];
  if (!isDayKey(day) || list.includes(day)) return list;
  return normalizeDays([...list, day]);
}

/** 올바른 날짜만 남기고 정렬·중복 제거한 뒤 최근 MAX_ACTIVE_DAYS개만 둔다. */
export function normalizeDays(days: readonly unknown[]): string[] {
  const unique = [...new Set(days.filter(isDayKey))].sort();
  return unique.slice(-MAX_ACTIVE_DAYS);
}

/**
 * 학습한 날 전체. 저장된 activeDays에 더해, 이 기능 이전 기록도 남은 시각으로 보충한다
 * (강의 완료·퀴즈 통과·마지막 퀴즈·확인 3분·멈춘 곳·수료 배지). 덮어써진 옛 날짜는 되살릴 수 없다.
 */
export function collectActiveDays(state: ProgressState): string[] {
  const stamps: string[] = [];
  for (const l of Object.values(state.lessons)) {
    if (l.completedAt) stamps.push(l.completedAt);
    if (l.quizPassedAt) stamps.push(l.quizPassedAt);
    if (l.lastQuiz) stamps.push(l.lastQuiz.at);
    if (l.check) stamps.push(l.check.at);
  }
  for (const p of Object.values(state.lastPosition)) stamps.push(p.at);
  for (const b of Object.values(state.badges)) stamps.push(b.earnedAt);
  const derived = stamps.map(kstDay).filter((d): d is string => d !== null);
  return [...new Set([...(state.activeDays ?? []), ...derived])].filter(isDayKey).sort();
}

export interface Streak {
  /** 오늘 또는 어제로 끝나는 연속 일수. 둘 다 쉬었으면 0 */
  current: number;
  /** 가장 길었던 연속 일수 */
  longest: number;
  studiedToday: boolean;
}

/** 정렬된 날짜 목록에서 각 연속 구간(끝 날짜·길이). */
function runs(sorted: readonly string[]): Array<{ end: string; length: number }> {
  const out: Array<{ end: string; length: number }> = [];
  for (const day of sorted) {
    const last = out[out.length - 1];
    if (last && shiftDay(last.end, 1) === day) {
      last.end = day;
      last.length += 1;
    } else if (!last || last.end !== day) {
      out.push({ end: day, length: 1 });
    }
  }
  return out;
}

/** today(한국 날짜) 기준 연속 학습. 오늘 아직 안 했어도 어제까지 이어졌으면 끊지 않는다. */
export function streakOf(days: readonly string[], today: string): Streak {
  const sorted = [...new Set(days.filter(isDayKey))].filter((d) => d <= today).sort();
  const all = runs(sorted);
  const longest = all.reduce((max, r) => Math.max(max, r.length), 0);
  const last = all[all.length - 1];
  const studiedToday = last?.end === today;
  const alive = last && (studiedToday || last.end === shiftDay(today, -1));
  return { current: alive ? last.length : 0, longest, studiedToday };
}

/** 처음으로 n일 연속을 채운 날. 아직이면 null. */
export function firstStreakReached(days: readonly string[], n: number): string | null {
  let run = 0;
  let prev: string | null = null;
  for (const day of [...new Set(days.filter(isDayKey))].sort()) {
    run = prev !== null && shiftDay(prev, 1) === day ? run + 1 : 1;
    prev = day;
    if (run >= n) return day;
  }
  return null;
}

export interface DayCell {
  day: string;
  active: boolean;
  isToday: boolean;
}

/** today로 끝나는 최근 n일(오래된 날부터). */
export function recentDays(days: readonly string[], today: string, n = 14): DayCell[] {
  const set = new Set(days);
  return Array.from({ length: n }, (_, i) => {
    const day = shiftDay(today, i - (n - 1));
    return { day, active: set.has(day), isToday: day === today };
  });
}
