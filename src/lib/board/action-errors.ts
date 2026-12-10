import type { ActionErrorCode, ActionFailure } from "./action-types";
import type { WriteFieldErrors } from "./write-schema";

/** 어떤 일을 하다 난 오류인지. 같은 DB 오류라도 안내 문구가 달라진다. */
export type ActionKind = "post" | "comment" | "like" | "scrap" | "report";
export type ReportTargetType = "post" | "comment";

export type DeleteTarget = "post" | "comment";

export interface DbErrorLike {
  readonly code?: string | null;
  readonly message?: string | null;
}

const BASE_MESSAGES: Record<ActionErrorCode, string> = {
  login: "로그인이 필요해요. 로그인한 뒤 다시 시도해 주세요.",
  unavailable: "지금은 이 기능을 쓸 수 없어요. 잠시 뒤에 다시 시도해 주세요.",
  invalid: "입력한 내용을 다시 확인해 주세요.",
  failed: "지금은 처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
};

const EMAIL_UNCONFIRMED_MESSAGE =
  "이메일 인증을 마치면 이용할 수 있어요. 가입 확인 메일의 링크를 눌러 주세요.";

/** DB 트리거가 던지는 오류 이름 → 안내 문구. 원문은 사용자에게 보이지 않는다. */
const TRIGGER_MESSAGES: ReadonlyArray<readonly [marker: string, message: string]> = [
  ["board_write_banned", "글쓰기가 제한된 상태예요. 제한이 끝난 뒤에 다시 시도해 주세요."],
  ["consent_required", "가입 동의를 마치면 글을 쓸 수 있어요."],
  ["board_write_closed", "지금은 게시판 글쓰기를 잠시 멈췄어요. 잠시 뒤에 다시 시도해 주세요."],
  ["board_banned_word", "사용할 수 없는 표현이 있어요. 내용을 고친 뒤 다시 올려 주세요."],
  ["board_rate_limit_post", "글은 5분에 3개까지 올릴 수 있어요. 잠시 뒤에 다시 올려 주세요."],
  ["board_rate_limit_comment", "댓글을 너무 빠르게 남기고 있어요. 1분 뒤에 다시 시도해 주세요."],
  ["board_too_many_links", "링크는 글 하나에 3개까지만 넣을 수 있어요. 링크 수를 줄여 주세요."],
  ["board_duplicate_post", "같은 내용의 글을 이미 올렸어요. 내용을 바꿔서 올려 주세요."],
  ["board_invalid_parent", "답글을 달 수 없는 댓글이에요. 새 댓글로 남겨 주세요."],
  ["board_rate_limit_engagement", "추천·스크랩을 너무 빠르게 하고 있어요. 1분 뒤에 다시 시도해 주세요."],
  ["board_rate_limit_report", "신고를 너무 많이 했어요. 1시간 뒤에 다시 시도해 주세요."],
  ["board_report_target_missing", "신고하려는 글이나 댓글을 찾을 수 없어요."],
  ["nickname_change_too_soon", "닉네임은 바로 다시 바꿀 수 없어요. 며칠 뒤에 다시 시도해 주세요."],
];

/** 본인 글·댓글 삭제 RPC가 던지는 오류 이름. 원문은 사용자에게 보이지 않는다. */
const DELETE_MESSAGES: Record<DeleteTarget, Readonly<Record<string, string>>> = {
  post: {
    board_not_found: "글을 찾을 수 없어요.",
    board_not_owner: "내 글만 삭제할 수 있어요.",
    board_already_deleted: "이미 삭제된 글이에요.",
  },
  comment: {
    board_not_found: "댓글을 찾을 수 없어요.",
    board_not_owner: "내 댓글만 삭제할 수 있어요.",
    board_already_deleted: "이미 삭제된 댓글이에요.",
  },
};

export function failure(
  error: ActionErrorCode,
  message: string = BASE_MESSAGES[error],
  fieldErrors?: WriteFieldErrors,
): ActionFailure {
  return fieldErrors ? { ok: false, error, message, fieldErrors } : { ok: false, error, message };
}

function isAuthExpired(error: DbErrorLike): boolean {
  const message = (error.message ?? "").toLowerCase();
  return error.code === "PGRST301" || message.includes("jwt expired") || message.includes("not authenticated");
}

function isPolicyDenied(error: DbErrorLike): boolean {
  const message = (error.message ?? "").toLowerCase();
  return error.code === "42501" || message.includes("row-level security");
}

/**
 * Supabase(PostgREST) 오류를 사용자용 실패 결과로 바꾼다. 순수 함수라 테스트로 매핑표를 고정한다.
 * 알 수 없는 오류는 원문을 감추고 일반 안내만 돌려준다.
 */
export function mapDbError(
  error: DbErrorLike,
  kind: ActionKind,
  targetType: ReportTargetType = "post",
): ActionFailure {
  const message = error.message ?? "";
  for (const [marker, text] of TRIGGER_MESSAGES) {
    if (message.includes(marker)) return failure("failed", text);
  }
  if (error.code === "23505" && kind === "report") {
    return failure("failed", targetType === "comment" ? "이미 신고한 댓글이에요." : "이미 신고한 글이에요.");
  }
  if (isAuthExpired(error)) return failure("login");
  if (isPolicyDenied(error)) return failure("failed", EMAIL_UNCONFIRMED_MESSAGE);
  if (error.code === "23503") {
    return failure("failed", "대상 글이나 댓글을 찾을 수 없어요. 삭제됐을 수 있어요.");
  }
  return failure("failed");
}

/**
 * delete_own_post / delete_own_comment RPC 오류를 사용자용 실패 결과로 바꾼다.
 * 5종 이름(비로그인·이메일 미확인·없음·타인·이미 삭제)을 알려 주고, 그 밖의 오류는 mapDbError 로 넘긴다.
 */
export function mapDeleteError(error: DbErrorLike, target: DeleteTarget): ActionFailure {
  const message = error.message ?? "";
  if (message.includes("board_login_required")) return failure("login");
  if (message.includes("board_email_unconfirmed")) return failure("failed", EMAIL_UNCONFIRMED_MESSAGE);
  for (const [marker, text] of Object.entries(DELETE_MESSAGES[target])) {
    if (message.includes(marker)) return failure("failed", text);
  }
  return mapDbError(error, target);
}

/** 삭제 RPC가 돌려주는 정상적인 거절(사용자 실수·경합)인지. 오류 기록 대상에서 뺀다. */
export function isExpectedDeleteRejection(error: DbErrorLike): boolean {
  const message = error.message ?? "";
  return (
    message.includes("board_login_required") ||
    message.includes("board_email_unconfirmed") ||
    Object.keys(DELETE_MESSAGES.post).some((marker) => message.includes(marker))
  );
}
