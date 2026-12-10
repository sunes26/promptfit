import type { BoardCategoryId } from "@/lib/board/schema";
import type { BoardListQuery, BoardListResult } from "@/lib/board";
import { BoardEmpty } from "./BoardEmpty";
import { BoardSearchEmpty } from "./BoardSearchEmpty";
import { BoardMoreLink } from "./BoardMoreLink";
import { BoardMobileList } from "./BoardMobileList";
import { BoardPagination } from "./BoardPagination";
import { BoardSortRow } from "./BoardSortRow";
import { BoardTable } from "./BoardTable";
import { BoardTabs } from "./BoardTabs";

interface BoardListViewProps {
  query: BoardListQuery;
  result: BoardListResult;
  counts: Readonly<Record<BoardCategoryId | "all", number>>;
  /** 서버가 요청 시점에 만든 'YYYY-MM-DDTHH:mm'(KST). */
  now: string;
  /** 검색 요청 한도에 걸렸으면 다시 시도까지 남은 초 */
  searchRetryAfter?: number;
}

/** 탭·정렬·표(또는 모바일 목록)·페이지 이동을 묶은 메인 영역. 데이터는 모두 props로 받는다. 검색(query.q) 중이면 결과 목록이 된다. */
export function BoardListView({ query, result, counts, now, searchRetryAfter }: BoardListViewProps) {
  const empty = result.notices.length + result.posts.length === 0;
  return (
    <div className="min-w-0">
      <BoardTabs active={query.category} sort={query.sort} q={query.q} counts={counts} />
      <BoardSortRow total={result.total} category={query.category} sort={query.sort} q={query.q} />
      {empty ? (
        query.q ? (
          <BoardSearchEmpty q={query.q} retryAfter={searchRetryAfter} />
        ) : (
          <BoardEmpty />
        )
      ) : (
        <>
          <BoardTable notices={result.notices} posts={result.posts} now={now} />
          <BoardMobileList notices={result.notices} posts={result.posts} now={now} />
        </>
      )}
      <BoardPagination query={query} page={result.page} pageCount={result.pageCount} />
      <BoardMoreLink query={query} result={result} />
    </div>
  );
}
