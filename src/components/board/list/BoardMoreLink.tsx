import Link from "next/link";
import { boardListHref, type BoardListQuery, type BoardListResult } from "@/lib/board";

interface BoardMoreLinkProps {
  query: BoardListQuery;
  result: BoardListResult;
}

/**
 * 모바일 '게시글 더 보기'. 서버 컴포넌트라 누적 로딩 대신 다음 페이지로 가는 링크로 둔다
 * (JS 없이도 동작하고, 새로고침·뒤로 가기에서 목록이 그대로 복원된다).
 */
export function BoardMoreLink({ query, result }: BoardMoreLinkProps) {
  if (!result.hasMore && result.page <= 1) return null;
  const base = { category: query.category, sort: query.sort, q: query.q };
  return (
    <div className="flex flex-col gap-2 pb-9 pt-[22px] md:hidden">
      {result.hasMore && (
        <Link
          href={boardListHref({ ...base, page: result.page + 1 })}
          className="inline-flex w-full items-center justify-center rounded-[10px] border border-border-strong px-4 py-[13px] text-[0.875rem] font-medium text-text-primary"
        >
          게시글 더 보기
        </Link>
      )}
      {result.page > 1 && (
        <Link
          href={boardListHref({ ...base, page: result.page - 1 })}
          className="inline-flex w-full items-center justify-center py-2 text-[0.8125rem] text-text-secondary"
        >
          이전 게시글
        </Link>
      )}
    </div>
  );
}
