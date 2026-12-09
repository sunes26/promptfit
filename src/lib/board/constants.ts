export const BOARD_BASE_PATH = "/board";
export const BOARD_WRITE_PATH = "/board/write";

/** 목록 한 페이지의 글 수(공지는 별개로 1페이지 위에 고정). */
export const PAGE_SIZE = 13;

/** '이번 주 많이 읽은 글'이 보는 기간(일). */
export const POPULAR_WINDOW_DAYS = 7;

/** '답변을 기다리는 질문'으로 치는 최대 댓글 수. */
export const UNANSWERED_MAX_COMMENTS = 3;

export function boardPostPath(id: number): string {
  return `${BOARD_BASE_PATH}/${id}`;
}

export function boardEditPath(id: number): string {
  return `${BOARD_BASE_PATH}/${id}/edit`;
}
