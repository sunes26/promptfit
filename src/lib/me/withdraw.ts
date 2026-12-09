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
} as const;

export function isWithdrawConfirmed(input: string): boolean {
  return input.trim() === WITHDRAW_CONFIRM_TEXT;
}
