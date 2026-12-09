import type { WriteFieldErrors } from "./write-schema";

/** 서버 액션이 실패했을 때 화면이 분기하는 종류. 메시지는 항상 사용자에게 보여 줘도 되는 한국어다. */
export type ActionErrorCode = "login" | "unavailable" | "invalid" | "failed";

export interface ActionFailure {
  readonly ok: false;
  readonly error: ActionErrorCode;
  readonly message: string;
  /** 글쓰기 입력 검증 실패 때 필드별 안내 */
  readonly fieldErrors?: WriteFieldErrors;
}

export type ActionResult = { readonly ok: true } | ActionFailure;
export type ToggleLikeResult = { readonly ok: true; readonly liked: boolean } | ActionFailure;
export type ToggleScrapResult = { readonly ok: true; readonly scrapped: boolean } | ActionFailure;
