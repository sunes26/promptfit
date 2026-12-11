/** 보관함 공용 타입과 한도. DB 제약(0037)과 같은 값을 쓴다. */

export const VAULT_LIMITS = {
  /** 로그인 회원 1인 최대 개수 */
  maxItems: 200,
  /** 비회원(이 브라우저) 최대 개수 */
  maxGuestItems: 20,
  title: 120,
  body: 8000,
  memo: 500,
  sourceRef: 200,
  sourceHref: 300,
  /**
   * blank_values JSON 최대 바이트(JSON.stringify 기준). DB는 jsonb 텍스트 16,384바이트로 막는데
   * jsonb 텍스트는 ": "·", " 공백이 붙어 더 크므로, 앱은 여유를 두고 15,000에서 먼저 막는다.
   */
  blankValuesBytes: 15000,
} as const;

export const SOURCE_TYPES = ["template", "lesson", "board", "custom"] as const;
export type VaultSourceType = (typeof SOURCE_TYPES)[number];

/** 카드 메타 줄·필터 칩에 쓰는 이름 */
export const SOURCE_LABEL: Record<VaultSourceType, string> = {
  template: "템플릿",
  lesson: "강의",
  board: "게시판",
  custom: "직접 작성",
};

/** 카드 메타 줄 앞머리("템플릿에서 · …"). 직접 쓴 것은 "직접 작성". */
export const SOURCE_FROM: Record<VaultSourceType, string> = {
  template: "템플릿에서",
  lesson: "강의에서",
  board: "게시판에서",
  custom: "직접 작성",
};

/** 화면이 다루는 보관함 항목(서버 행·브라우저 항목 공통 모양). 시각은 ISO 문자열. */
export interface VaultItem {
  id: string;
  title: string;
  body: string;
  /** 저장할 때의 원문. 직접 쓴 것은 null */
  originalBody: string | null;
  sourceType: VaultSourceType;
  /** 같은 출처 판별 키(템플릿 id, 강의 예시 키, 게시판 post:id). 직접 쓴 것은 null */
  sourceRef: string | null;
  /** 원본으로 가는 사이트 안 경로 */
  sourceHref: string | null;
  blankValues: Record<string, string>;
  memo: string;
  createdAt: string;
  updatedAt: string;
}

/** 새로 저장할 때 넘기는 값 */
export interface VaultCreateInput {
  title: string;
  body: string;
  originalBody: string | null;
  sourceType: VaultSourceType;
  sourceRef: string | null;
  sourceHref: string | null;
  blankValues: Record<string, string>;
  memo?: string;
}

/** 고칠 수 있는 값(출처·원본은 못 바꾼다) */
export interface VaultUpdateInput {
  title?: string;
  body?: string;
  blankValues?: Record<string, string>;
  memo?: string;
}

export type VaultErrorCode = "invalid" | "login" | "limit" | "not_found" | "rate_limited" | "unavailable" | "failed";

export type VaultResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly code: VaultErrorCode; readonly message: string };

export const VAULT_MESSAGES: Record<VaultErrorCode, string> = {
  invalid: "입력을 확인해 주세요.",
  login: "로그인이 필요해요.",
  limit: `보관함에는 ${VAULT_LIMITS.maxItems}개까지 저장할 수 있어요. 안 쓰는 프롬프트를 지운 뒤 다시 저장해 주세요.`,
  not_found: "프롬프트를 찾을 수 없어요. 이미 지웠을 수 있어요.",
  rate_limited: "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.",
  unavailable: "지금은 보관함을 쓸 수 없어요. 잠시 뒤에 다시 시도해 주세요.",
  failed: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
};

export const GUEST_LIMIT_MESSAGE = `이 브라우저에는 ${VAULT_LIMITS.maxGuestItems}개까지 저장할 수 있어요. 로그인하면 ${VAULT_LIMITS.maxItems}개까지 저장해요.`;
