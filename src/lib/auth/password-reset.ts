/** 비밀번호 재설정 요청 화면과 API(/api/auth/reset-password)가 함께 쓰는 값. */

export const RESET_REQUEST_PATH = "/api/auth/reset-password";
/** 재설정 메일을 요청하는 화면 */
export const RESET_REQUEST_PAGE = "/login/reset";
/** 재설정 링크를 누르고 돌아와 새 비밀번호를 정하는 화면 */
export const RESET_NEW_PATH = "/login/reset/new";

export const RESET_MESSAGES = {
  invalidEmail: "이메일 주소를 다시 확인해 주세요. 예: name@example.com",
  rateLimited: "요청이 너무 잦아요. 잠시 뒤에 다시 시도해 주세요.",
  failed: "지금은 처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
} as const;

const MINUTE_MS = 60 * 1000;
export const RESET_LIMITS = {
  ip: { limit: 5, windowMs: 10 * MINUTE_MS },
  email: { limit: 3, windowMs: 60 * MINUTE_MS },
} as const;

/** 메일 속 링크가 돌아올 주소. 요청 헤더가 아니라 정해 둔 사이트 주소로만 만든다. */
export function resetRedirectUrl(siteUrl: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/auth/callback?next=${RESET_NEW_PATH}`;
}
