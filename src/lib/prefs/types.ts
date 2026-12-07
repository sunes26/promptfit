/**
 * 이 기기에만 저장하는 선택값(선호 저장소). 진도(`promptfit:progress:v1`)와 키·파일을 나눈다.
 * 값은 늘리기만 하고 지우지 않는다. 모르는 값은 검사기가 그 필드만 버린다.
 */
export const PREFS_VERSION = 1 as const;

/** 1강에서 고르는 도구. "etc" = 이미 쓰는 다른 도구(그대로 쓰세요). */
export const TOOL_IDS = ["chatgpt", "claude", "gemini", "etc"] as const;
export type ToolPref = (typeof TOOL_IDS)[number];

export const AUDIENCE_IDS = ["work", "life"] as const;
export type AudiencePref = (typeof AUDIENCE_IDS)[number];

/** 레벨 진단 결과(C8). */
export interface DiagnosticPref {
  at: string;
  startLessonId: string;
  mustSee: readonly string[];
}

export interface Prefs {
  readonly version: typeof PREFS_VERSION;
  readonly tool?: ToolPref;
  /** tool을 고른 시각(ISO 8601) */
  readonly toolAt?: string;
  readonly audience?: AudiencePref;
  readonly diagnostic?: DiagnosticPref;
}
