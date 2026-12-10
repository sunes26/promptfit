/**
 * 게시판 분류·정렬 목록. zod 같은 무거운 의존성이 없는 파일이라 클라이언트 컴포넌트가 바로 import해도 번들에 스키마가 함께 들어가지 않는다.
 * zod 스키마(schema.ts)는 이 목록에서 enum을 만든다.
 */

/** 게시판 분류. 'notice'는 운영팀 공지 전용이며 분류 탭에는 나오지 않는다. */
export const BOARD_CATEGORIES = [
  { id: "question", label: "질문" },
  { id: "prompt", label: "프롬프트 공유" },
  { id: "tips", label: "쓰는 법·팁" },
  { id: "showcase", label: "만든 것 자랑" },
  { id: "chat", label: "잡담" },
] as const;

export const BOARD_CATEGORY_IDS = ["question", "prompt", "tips", "showcase", "chat"] as const;
export type BoardCategoryId = (typeof BOARD_CATEGORIES)[number]["id"];
export type BoardPostCategory = BoardCategoryId | "notice";

export const BOARD_SORTS = [
  { id: "latest", label: "최신순" },
  { id: "popular", label: "인기순" },
  { id: "comments", label: "댓글 많은 순" },
] as const;

export const BOARD_SORT_IDS = ["latest", "popular", "comments"] as const;
export type BoardSort = (typeof BOARD_SORTS)[number]["id"];

export function isBoardCategoryId(value: unknown): value is BoardCategoryId {
  return typeof value === "string" && (BOARD_CATEGORY_IDS as readonly string[]).includes(value);
}

export function isBoardSort(value: unknown): value is BoardSort {
  return typeof value === "string" && (BOARD_SORT_IDS as readonly string[]).includes(value);
}
