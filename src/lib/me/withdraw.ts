/** 회원 탈퇴 화면과 API(/api/account/withdraw)가 함께 쓰는 값. */

export const WITHDRAW_PATH = "/api/account/withdraw";

/** 확인 칸에 입력하는 글자. 서버도 같은 값을 한 번 더 확인한다. */
export const WITHDRAW_CONFIRM_TEXT = "탈퇴";

export const WITHDRAW_MESSAGES = {
  unauthorized: "로그인이 풀렸어요. 다시 로그인한 뒤 시도해 주세요.",
  forbidden: "이 요청은 처리할 수 없어요.",
  confirm: `확인 칸에 '${WITHDRAW_CONFIRM_TEXT}'를 입력해 주세요.`,
  rateLimited: "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.",
  unavailable: "지금은 탈퇴를 처리할 수 없어요. 문의하기로 알려 주세요.",
  server: "탈퇴를 처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  reauth: "안전을 위해 로그인한 지 10분이 지나면 탈퇴할 수 없어요. 다시 로그인한 뒤 시도해 주세요.",
} as const;

/**
 * 탈퇴 직전 재인증. 비밀번호가 없는 소셜 회원도 같은 기준을 쓰도록, 이메일·소셜 모두
 * "이 세션에서 마지막으로 로그인한 시각"(JWT amr의 timestamp)이 최근이어야 탈퇴를 받는다.
 * 토큰 갱신(refresh)으로는 이 시각이 바뀌지 않으므로, 오래 열어 둔 세션이나 빼앗긴 쿠키만으로는 탈퇴할 수 없다.
 */
export const REAUTH_MAX_AGE_SEC = 10 * 60;
/** 앞으로 이만큼보다 더 먼 미래의 로그인 시각은 믿지 않는다(시계 오차 허용 폭). */
const REAUTH_FUTURE_SKEW_SEC = 60;
export const REAUTH_ERROR_CODE = "reauth_required";
/** 재로그인 뒤 돌아올 곳. */
export const WITHDRAW_REAUTH_PATH = `/login?next=${encodeURIComponent("/me/settings")}`;

/** amr 클레임(객체 배열 형식)에서 가장 최근 로그인 시각(초). 쓸 수 있는 값이 없으면 null. */
export function latestAuthTime(amr: unknown): number | null {
  if (!Array.isArray(amr)) return null;
  let latest: number | null = null;
  for (const entry of amr) {
    if (typeof entry !== "object" || entry === null) continue;
    const timestamp = (entry as Record<string, unknown>).timestamp;
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) continue;
    if (latest === null || timestamp > latest) latest = timestamp;
  }
  return latest;
}

export function isRecentAuth(amr: unknown, nowSec: number, maxAgeSec: number = REAUTH_MAX_AGE_SEC): boolean {
  const at = latestAuthTime(amr);
  if (at === null) return false;
  if (at > nowSec + REAUTH_FUTURE_SKEW_SEC) return false;
  return nowSec - at <= maxAgeSec;
}

export function isWithdrawConfirmed(input: string): boolean {
  return input.trim() === WITHDRAW_CONFIRM_TEXT;
}
