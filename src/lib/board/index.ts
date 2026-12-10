// 시드 데이터(zod 검증 포함)를 끌어오는 배럴이라 서버에서만 쓴다. 클라이언트 컴포넌트는 format·search-params·categories·constants를 직접 import한다.
import "server-only";

export { BOARD_BASE_PATH, BOARD_WRITE_PATH, PAGE_SIZE, boardPostPath } from "./constants";
export { BOARD_POSTS } from "./data";
export {
  formatBoardCommentTime,
  formatBoardDate,
  formatBoardDateTime,
  formatBoardRelative,
  formatCount,
  getCategoryLabel,
} from "./format";
export { currentBoardNow } from "./now";
export {
  getAdjacentPosts,
  getBoardPost,
  getCategoryCounts,
  getPopularThisWeek,
  getUnansweredQuestions,
  queryBoardPosts,
  type BoardListResult,
} from "./query";
export {
  DEFAULT_BOARD_QUERY,
  boardListHref,
  parseBoardSearchParams,
  type BoardListQuery,
} from "./search-params";
export * from "./schema";
