/**
 * 수신 동의 2년 주기(정보통신망법 시행령 제62조의3).
 * 동의일부터 2년마다, 매 2년이 되는 해의 동의일 전까지 확인한다 → 확인 마감일 = 동의일 + 2년×k 중 아직 안 지난 첫 번째.
 * 마감 30일 전부터 안내를 보낸다. 동의일이 2월 29일이면 평년엔 2월 28일로 본다(더 이른 쪽).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const RECONFIRM_YEARS = 2;
export const RECONFIRM_LEAD_DAYS = 30;

function addYears(date: Date, years: number): Date {
  const out = new Date(date.getTime());
  out.setUTCFullYear(date.getUTCFullYear() + years);
  // 2/29 → 3/1로 넘어갔으면 그 달 0일(= 2월 말일)로 되돌린다.
  if (out.getUTCMonth() !== date.getUTCMonth()) out.setUTCDate(0);
  return out;
}

/** now 이후(now 포함 안 함)의 첫 확인 마감일. */
export function nextReconfirmDeadline(agreedAt: Date, now: Date): Date {
  for (let k = 1; ; k += 1) {
    const deadline = addYears(agreedAt, RECONFIRM_YEARS * k);
    if (deadline.getTime() > now.getTime()) return deadline;
  }
}

/** 확인 안내를 보낼 때인가: 마감이 30일 안으로 다가왔고 아직 지나지 않았다. */
export function reconfirmDeadlineIfDue(agreedAt: Date, now: Date): Date | null {
  if (Number.isNaN(agreedAt.getTime())) return null;
  const deadline = nextReconfirmDeadline(agreedAt, now);
  const remaining = deadline.getTime() - now.getTime();
  return remaining > 0 && remaining <= RECONFIRM_LEAD_DAYS * DAY_MS ? deadline : null;
}
