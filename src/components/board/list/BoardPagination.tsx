import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { boardListHref, type BoardListQuery } from "@/lib/board";

const WINDOW = 10;
const ITEM = "inline-flex items-center justify-center rounded-lg text-[0.875rem]";

/** 현재 페이지가 속한 10개 묶음의 페이지 번호. */
export function pageWindow(page: number, pageCount: number): number[] {
  const start = Math.floor((page - 1) / WINDOW) * WINDOW + 1;
  const end = Math.min(start + WINDOW - 1, pageCount);
  return Array.from({ length: Math.max(end - start + 1, 0) }, (_, i) => start + i);
}

interface BoardPaginationProps {
  query: BoardListQuery;
  page: number;
  pageCount: number;
}

/** 데스크톱 페이지 이동. 모바일에서는 '더 보기'가 대신한다. */
export function BoardPagination({ query, page, pageCount }: BoardPaginationProps) {
  if (pageCount <= 1) return null;
  const hrefFor = (p: number) => boardListHref({ category: query.category, sort: query.sort, q: query.q, page: p });
  return (
    <nav aria-label="페이지 이동" className="hidden justify-center pt-9 md:flex">
      <ul className="flex items-center gap-1.5">
        {page > 1 && (
          <li>
            <Link href={hrefFor(page - 1)} className={cn(ITEM, "px-2.5 py-[7px] font-medium text-text-secondary")}>
              ‹ 이전
            </Link>
          </li>
        )}
        {pageWindow(page, pageCount).map((p) => (
          <li key={p}>
            <Link
              href={hrefFor(p)}
              aria-current={p === page ? "page" : undefined}
              aria-label={`${p}페이지`}
              className={cn(
                ITEM,
                "size-[34px]",
                p === page ? "bg-bg-inverse font-bold text-text-inverse" : "font-medium text-text-secondary hover:bg-bg-surface",
              )}
            >
              {p}
            </Link>
          </li>
        ))}
        {page < pageCount && (
          <li>
            <Link href={hrefFor(page + 1)} className={cn(ITEM, "px-2.5 py-[7px] font-medium text-text-secondary")}>
              다음 ›
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
