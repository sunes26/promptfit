import type { ProgressState } from "./types";

/** 계정 학습 기록 API(/api/progress)와 브라우저 동기화가 함께 쓰는 값. */
export const PROGRESS_API_PATH = "/api/progress";

export interface ProgressSnapshot {
  /** 계정에 저장된 기록. 아직 없으면 null */
  state: ProgressState | null;
  /** 계정 기록 버전. 아직 없으면 null */
  revision: number | null;
}

export type ProgressApiResponse =
  | { success: true; data: ProgressSnapshot }
  | { success: false; error: { message: string } };

export const PROGRESS_MESSAGES = {
  unauthorized: "로그인이 필요해요.",
  forbidden: "이 요청은 처리할 수 없어요.",
  invalid: "학습 기록 형식이 올바르지 않거나 너무 커요.",
  rateLimited: "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.",
  conflict: "다른 기기와 동시에 저장하고 있어요. 잠시 뒤에 다시 시도해 주세요.",
  server: "학습 기록을 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
} as const;
