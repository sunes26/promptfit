import { boardListHref, type BoardListQuery } from "./search-params";

/**
 * 목록 주소의 canonical 경로.
 * - 분류 탭(category)과 page는 자기 참조 canonical을 갖는다. 1페이지는 page를 생략해 /board로 정규화한다.
 * - 정렬(sort)은 같은 글을 순서만 바꿔 보여 주므로 canonical에서 뺀다(중복 콘텐츠 방지).
 * - 범위 밖 page는 요청한 값을 그대로 둔다. 색인에서 빼는 일은 robots(noindex)가 맡는다.
 * 기본값 생략 규칙은 boardListHref를 그대로 쓴다.
 */
export function boardListCanonicalPath(query: BoardListQuery): string {
  return boardListHref({ category: query.category, page: query.page });
}
