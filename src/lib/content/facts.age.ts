/**
 * 사실 확인일의 "낡음" 계산. 순수 함수만 두어 서버·클라이언트·테스트가 같이 쓴다.
 * 현재 시각은 항상 인자로 받는다(서버 프리렌더 중 Date.now() 호출을 피하고, 테스트에서 날짜를 주입하려고).
 */

const DAY_MS = 86_400_000;

export type FactAge = "fresh" | "warn" | "report";

export interface AgePolicy {
  warnAfterDays: number;
  reportAfterDays: number;
}

/** YYYY-MM-DD를 UTC 자정 밀리초로. 형식이 틀리면 NaN. */
export function parseIsoDay(iso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return Number.NaN;
  return Date.parse(`${iso}T00:00:00Z`);
}

/** 확인일부터 now까지 지난 날수(UTC 날짜 기준, 내림). 확인일이 미래면 0. */
export function ageInDays(verifiedAt: string, now: Date | number): number {
  const nowMs = typeof now === "number" ? now : now.getTime();
  const start = parseIsoDay(verifiedAt);
  if (Number.isNaN(start) || Number.isNaN(nowMs)) return Number.NaN;
  return Math.max(0, Math.floor((nowMs - start) / DAY_MS));
}

/**
 * warnAfterDays 초과 → warn(본문 배지 경고), reportAfterDays 초과 → report(목록 리포트).
 * "초과"라서 정확히 90일째는 아직 fresh다.
 */
export function classifyAge(verifiedAt: string, now: Date | number, policy: AgePolicy): FactAge {
  const days = ageInDays(verifiedAt, now);
  if (Number.isNaN(days)) return "report";
  if (days > policy.reportAfterDays) return "report";
  if (days > policy.warnAfterDays) return "warn";
  return "fresh";
}

/** 날짜 목록에서 가장 최근 날짜(없으면 undefined). YYYY-MM-DD는 문자열 비교가 날짜 순서와 같다. */
export function newestDate(dates: readonly string[]): string | undefined {
  return dates.reduce<string | undefined>((max, d) => (max === undefined || d > max ? d : max), undefined);
}

/**
 * 결정 8(§7-3 기준): 강의 lastVerified가 본문이 부르는 Fact의 최신 확인일보다 오래됐으면 true.
 * 강의를 직접 다시 실행해 확인한 날짜가, 사실이 갱신된 날보다 앞서면 본문을 다시 봐야 한다.
 */
export function isLessonOlderThanFacts(lessonLastVerified: string, factDates: readonly string[]): boolean {
  const newest = newestDate(factDates);
  return newest !== undefined && lessonLastVerified < newest;
}

/** "2026-12-07" → "2026.12.07" */
export function formatVerifiedDate(iso: string): string {
  return iso.replaceAll("-", ".");
}
