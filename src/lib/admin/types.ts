/** 운영 권한 단계. profiles.role과 같은 값이다. */
export type AdminRole = "moderator" | "admin";

export type ReportTargetType = "post" | "comment";
export type ContentStatus = "visible" | "hidden" | "deleted";
export type InboxKind = "error_report" | "course_request" | "contact";

/** 처분 결과. 메시지는 사용자(운영자)에게 그대로 보여 줘도 되는 고정 문구다. */
export type AdminActionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };
