import { BOARD_PREVIEW_LIMIT, boardSnippet, type BoardSearchResponse } from "@/lib/search/board-results";
import { stripFormat } from "./body-format";
import { boardPostPath } from "./constants";
import { formatBoardDate, getCategoryLabel } from "./format";
import type { BoardPost } from "./schema";

/** 본문 문단에서 서식 기호를 빼고 한 줄로 잇는다. */
function plainBody(post: BoardPost): string {
  return post.body.map((paragraph) => stripFormat(paragraph)).join(" ");
}

/**
 * 게시판 검색 결과(최신순)를 통합 검색 화면에 줄 모양으로 바꾼다. 상위 BOARD_PREVIEW_LIMIT개만 담는다.
 * now는 KST 'YYYY-MM-DDTHH:mm'(오늘 글은 시각으로 보여 준다).
 */
export function toBoardSearchResponse(
  posts: readonly BoardPost[],
  total: number,
  query: string,
  now: string,
): BoardSearchResponse {
  return {
    total,
    items: posts.slice(0, BOARD_PREVIEW_LIMIT).map((post) => ({
      id: post.id,
      href: boardPostPath(post.id),
      category: getCategoryLabel(post.category),
      title: post.title,
      snippet: boardSnippet(plainBody(post), query),
      author: post.author,
      commentCount: post.commentCount,
      date: formatBoardDate(post.postedAt, now),
    })),
  };
}
