import { Fragment } from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { BOARD_SORTS, type BoardCategoryId, type BoardSort } from "@/lib/board/categories";
import { formatCount } from "@/lib/board/format";
import { boardListHref } from "@/lib/board/search-params";

interface BoardSortRowProps {
  total: number;
  category: BoardCategoryId | "all";
  sort: BoardSort;
  /** 검색 중이면 검색어. '‘낱말’ 검색 결과 N개'와 검색 지우기 링크를 보여 준다. */
  q?: string;
}

/** 필터 결과 개수와 정렬 링크. 정렬을 바꾸면 page는 1, 분류는 유지한다. */
export function BoardSortRow({ total, category, sort, q }: BoardSortRowProps) {
  return (
    <div className="flex items-center py-3 text-[0.75rem] md:py-3.5 md:text-[0.8125rem]">
      {q ? (
        <p className="min-w-0 flex-1 text-text-secondary">
          <span className="font-medium text-text-primary">
            ‘<span className="break-all">{q}</span>’ 검색 결과 {formatCount(total)}개
          </span>
          <Link
            href={boardListHref({ category, sort })}
            className="ml-2.5 text-accent underline underline-offset-2"
          >
            검색 지우기
          </Link>
        </p>
      ) : (
        <p className="flex-1 text-text-secondary">전체 {formatCount(total)}개</p>
      )}
      <nav aria-label="정렬">
        <ul className="flex items-center gap-2.5 md:gap-3">
          {BOARD_SORTS.map((option, index) => (
            <Fragment key={option.id}>
              {index > 0 && (
                <li aria-hidden="true" className="hidden text-border-strong md:block">
                  ·
                </li>
              )}
              <li>
                <Link
                  href={boardListHref({ category, sort: option.id, q })}
                  aria-current={option.id === sort ? "true" : undefined}
                  className={cn(
                    "whitespace-nowrap",
                    option.id === sort
                      ? "font-bold text-text-primary"
                      : "text-text-secondary hover:text-text-primary",
                  )}
                >
                  {option.label}
                </Link>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>
    </div>
  );
}
