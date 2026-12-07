// 주차 키와 수집 기간 계산. 모든 계산은 UTC 정수 연산으로 하고 KST(UTC+9)는 오프셋으로만 다룬다.
import type { Period } from "./types";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const KST_OFFSET_MS = 9 * HOUR_MS;
const WEEK_KEY_RE = /^(\d{4})-W(\d{2})$/;

export interface ParsedWeekKey {
  readonly year: number;
  readonly week: number;
}

/** 해당 연도 ISO 1주차의 월요일(UTC 자정). 1월 4일은 항상 1주차에 속한다. */
function mondayOfWeekOne(year: number): number {
  const jan4 = Date.UTC(year, 0, 4);
  const dow = new Date(jan4).getUTCDay(); // 0=일
  return jan4 - ((dow + 6) % 7) * DAY_MS;
}

function weeksInYear(year: number): number {
  return Math.round((mondayOfWeekOne(year + 1) - mondayOfWeekOne(year)) / (7 * DAY_MS));
}

export function parseWeekKey(key: string): ParsedWeekKey {
  const m = WEEK_KEY_RE.exec(key);
  if (!m) throw new Error(`주차 키 형식이 올바르지 않습니다: "${key}" (예: 2026-W49)`);
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (week < 1 || week > weeksInYear(year)) {
    throw new Error(`${year}년에는 ${week}주차가 없습니다: "${key}" (1~${weeksInYear(year)})`);
  }
  return { year, week };
}

function formatWeekKey(year: number, week: number): string {
  return `${year}-W${String(week).padStart(2, "0")}`;
}

/** UTC 자정 기준 날짜가 속한 ISO 주차 키 */
function weekKeyOfUtcDay(dayMs: number): string {
  const dow = new Date(dayMs).getUTCDay();
  const thursday = dayMs + (3 - ((dow + 6) % 7)) * DAY_MS;
  const year = new Date(thursday).getUTCFullYear();
  const ordinal = Math.floor((thursday - Date.UTC(year, 0, 1)) / DAY_MS);
  return formatWeekKey(year, Math.floor(ordinal / 7) + 1);
}

/** 발행 주차 = 기간 종료 금요일이 속한 ISO 주. 기간은 토 00:00 ~ 금 23:59:59.999 (KST). */
export function periodForWeek(weekKey: string): Period {
  const { year, week } = parseWeekKey(weekKey);
  const fridayUtcMidnight = mondayOfWeekOne(year) + ((week - 1) * 7 + 4) * DAY_MS;
  const start = new Date(fridayUtcMidnight - 6 * DAY_MS - KST_OFFSET_MS);
  const end = new Date(fridayUtcMidnight + DAY_MS - KST_OFFSET_MS - 1);
  return { start, end, weekKey: formatWeekKey(year, week) };
}

/** now 기준 가장 최근에 끝난 기간의 키. 금요일 당일은 아직 끝나지 않았으므로 직전 금요일을 쓴다. */
export function currentWeekKey(now: Date): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const todayUtcMidnight = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate());
  const dow = kst.getUTCDay();
  const daysBack = (dow - 5 + 7) % 7 || 7;
  return weekKeyOfUtcDay(todayUtcMidnight - daysBack * DAY_MS);
}
