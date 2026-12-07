/**
 * GA4 이벤트 전송. 화면 코드는 gtag를 직접 부르지 않고 `track()`만 쓴다.
 *
 * 개인정보 보호 규칙(전송 직전에 자동 적용):
 * - 키 이름에 email · nick · name · phone · address · password · token · user 가
 *   들어 있는 값은 통째로 버린다.
 * - 문자열 값이 100자를 넘으면 앞 100자만 보낸다(검색어 등 입력 내용 보호).
 * - 서버 실행 중이거나 gtag가 없으면(GA_ID 미설정, 광고 차단 등) 아무 일도 하지 않는다.
 */
export type AnalyticsEvent =
  | "prompt_copy"
  | "open_in_tool"
  | "lesson_start"
  | "lesson_complete"
  | "quiz_submit"
  | "selfcheck_done"
  | "tool_select"
  | "savepoint_reach"
  | "check3_saved"
  | "log3_submit"
  | "diag_start"
  | "diag_result"
  | "sign_up"
  | "error_report"
  | "search";

export type AnalyticsParams = Readonly<Record<string, string | number | boolean>>;

export const MAX_PARAM_TEXT_LENGTH = 100;

const PII_KEY_PATTERN = /email|nick|name|phone|address|password|token|user/i;

type GtagFn = (command: "event", name: string, params?: Record<string, string | number | boolean>) => void;

declare global {
  interface Window {
    gtag?: GtagFn;
  }
}

/** PII로 보이는 키를 빼고 긴 문자열을 자른 새 객체를 돌려준다(원본은 건드리지 않음). */
export function sanitizeParams(params: AnalyticsParams): Record<string, string | number | boolean> {
  const entries = Object.entries(params)
    .filter(([key]) => !PII_KEY_PATTERN.test(key))
    .map(([key, value]): [string, string | number | boolean] => [
      key,
      typeof value === "string" && value.length > MAX_PARAM_TEXT_LENGTH
        ? value.slice(0, MAX_PARAM_TEXT_LENGTH)
        : value,
    ]);
  return Object.fromEntries(entries);
}

export function track(name: AnalyticsEvent, params?: AnalyticsParams): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, params ? sanitizeParams(params) : undefined);
}
