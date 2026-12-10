import type { AdminActionResult } from "./types";

export interface RpcErrorLike {
  readonly code?: string | null;
  readonly message?: string | null;
}

export const ADMIN_MESSAGES = {
  forbidden: "이 작업을 할 권한이 없어요.",
  notFound: "대상을 찾을 수 없어요. 이미 처리됐거나 삭제됐을 수 있어요.",
  invalid: "입력한 내용을 다시 확인해 주세요.",
  reason: "처리 사유를 2자 이상 500자 이하로 적어 주세요.",
  unavailable: "지금은 처리할 수 없어요. 잠시 뒤에 다시 시도해 주세요.",
  forbiddenTarget: "이 계정은 처리할 수 없어요(본인이거나 보호된 계정).",
  lastAdmin: "마지막 관리자는 강등할 수 없어요.",
  authorDeleted: "작성자가 직접 삭제한 글·댓글은 복구할 수 없어요.",
  contentPurged: "보관 기간이 지나 내용을 지운 글·댓글은 복구할 수 없어요.",
  duplicateWord: "이미 등록한 금칙어예요.",
  tooManyWords: "금칙어는 500개까지 등록할 수 있어요.",
  failed: "처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
} as const;

export function fail(message: string): AdminActionResult {
  return { ok: false, message };
}

/** RPC가 던지는 오류 이름 → 운영자용 고정 문구. 원문은 화면에 내보내지 않는다. */
export function mapRpcError(error: RpcErrorLike): AdminActionResult {
  const message = error.message ?? "";
  if (message.includes("forbidden_target")) return fail(ADMIN_MESSAGES.forbiddenTarget);
  if (message.includes("duplicate_word")) return fail(ADMIN_MESSAGES.duplicateWord);
  if (message.includes("too_many_words")) return fail(ADMIN_MESSAGES.tooManyWords);
  if (message.includes("last_admin")) return fail(ADMIN_MESSAGES.lastAdmin);
  if (error.code === "42501" || message.includes("forbidden")) return fail(ADMIN_MESSAGES.forbidden);
  if (error.code === "P0002" || message.includes("not_found")) return fail(ADMIN_MESSAGES.notFound);
  if (message.includes("author_deleted")) return fail(ADMIN_MESSAGES.authorDeleted);
  if (message.includes("content_purged")) return fail(ADMIN_MESSAGES.contentPurged);
  if (message.includes("invalid_reason")) return fail(ADMIN_MESSAGES.reason);
  if (error.code === "22023" || message.includes("invalid_")) return fail(ADMIN_MESSAGES.invalid);
  return fail(ADMIN_MESSAGES.failed);
}
