/**
 * 발송 시각 규칙. 광고성 메일은 한국 시간 21시~08시에 보내지 않는다(정보통신망법 제50조 제3항).
 * 크론 시각(월 09·10시 KST)으로 이미 지키지만, 수동 호출이나 지연에 대비해 한 번 더 막는다.
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function kstHour(now: Date): number {
  return new Date(now.getTime() + KST_OFFSET_MS).getUTCHours();
}

export function isAdQuietHour(now: Date): boolean {
  const h = kstHour(now);
  return h >= 21 || h < 8;
}

/** 한국 날짜 "YYYY-MM-DD". */
export function kstDate(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD"(한국 날짜)가 now 기준 최근 days일 안(오늘 포함)인지. 미래 날짜는 아니다. */
export function isWithinLastDays(isoDate: string, now: Date, days: number): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const today = Date.parse(`${kstDate(now)}T00:00:00Z`);
  const target = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(target)) return false;
  const diff = today - target;
  return diff >= 0 && diff < days * DAY_MS;
}

/** 그 주 월요일(한국 날짜). 주 단위 중복 방지 키에 쓴다. */
export function kstWeekMonday(now: Date): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const dow = (kst.getUTCDay() + 6) % 7; // 월=0
  return new Date(kst.getTime() - dow * DAY_MS).toISOString().slice(0, 10);
}
