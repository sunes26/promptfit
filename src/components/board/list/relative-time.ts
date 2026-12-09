const PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

function parts(value: string): [number, number, number, number, number] {
  const match = PATTERN.exec(value);
  if (!match) throw new Error(`게시판 날짜 형식이 올바르지 않습니다: ${value}`);
  const [y, mo, d, h, mi] = match.slice(1).map(Number);
  return [y, mo, d, h, mi];
}

function toMs(value: string): number {
  const [y, mo, d, h, mi] = parts(value);
  return Date.UTC(y, mo - 1, d, h, mi);
}

function toDayMs(value: string): number {
  const [y, mo, d] = parts(value);
  return Date.UTC(y, mo - 1, d);
}

/**
 * 기준 시각(now) 대비 상대 시간. 형식은 둘 다 'YYYY-MM-DDTHH:mm'.
 * 1시간 미만 '방금 전', 같은 날 'N시간 전', 하루 전 '어제', 그 이전 'N일 전'.
 * now보다 미래인 글은 'MM.DD'로 표기한다.
 */
export function formatRelativeTime(postedAt: string, now: string): string {
  const diffMinutes = Math.floor((toMs(now) - toMs(postedAt)) / MS_PER_MINUTE);
  if (diffMinutes < 0) {
    const [, mo, d] = parts(postedAt);
    return `${String(mo).padStart(2, "0")}.${String(d).padStart(2, "0")}`;
  }
  if (diffMinutes < 60) return "방금 전";
  const dayDiff = Math.round((toDayMs(now) - toDayMs(postedAt)) / MS_PER_DAY);
  if (dayDiff <= 0) return `${Math.floor(diffMinutes / 60)}시간 전`;
  if (dayDiff === 1) return "어제";
  return `${dayDiff}일 전`;
}
