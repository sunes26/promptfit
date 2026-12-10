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

/** 조회수 기록 API 주소. 서버 액션이 아니라 Route Handler라서 쿠키를 써도 글 화면을 다시 그리지 않는다. */
export function boardViewApiPath(id: number): string {
  return `/api/board/${id}/view`;
}

/** 같은 사람이 글마다 24시간에 한 번만 세도록 거는 쿠키. 조회수 API 주소에서만 서버로 간다. */
export const VIEW_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24;

export function viewCookieName(id: number): string {
  return `bv_${id}`;
}
