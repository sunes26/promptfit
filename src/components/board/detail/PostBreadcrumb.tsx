import Link from "next/link";
import { BOARD_BASE_PATH, boardListHref, getCategoryLabel } from "@/lib/board";
import type { BoardPostCategory } from "@/lib/board/schema";

const LINK = "hover:text-text-primary hover:underline underline-offset-2";

interface PostBreadcrumbProps {
  category: BoardPostCategory;
}

/** 게시판 › 분류. 모바일은 '‹ 게시판 · 분류'로 구분 기호만 바뀐다(한 벌의 마크업, 기호는 숨김 처리). 공지는 분류 목록이 없어 글자만 둔다. */
export function PostBreadcrumb({ category }: PostBreadcrumbProps) {
  const label = getCategoryLabel(category);
  return (
    <nav aria-label="현재 위치" className="px-5 pb-3.5 pt-4 md:px-0 md:pb-5 md:pt-0">
      <ol className="flex items-center gap-1.5 whitespace-nowrap text-[0.8125rem] text-text-secondary md:gap-2">
        <li>
          <Link href={BOARD_BASE_PATH} className={LINK}>
            <span aria-hidden="true" className="md:hidden">
              ‹{" "}
            </span>
            게시판
          </Link>
        </li>
        <li aria-hidden="true" className="text-border-strong">
          <span className="md:hidden">·</span>
          <span className="hidden md:inline">›</span>
        </li>
        <li aria-current="page">
          {category === "notice" ? label : <Link href={boardListHref({ category })} className={LINK}>{label}</Link>}
        </li>
      </ol>
    </nav>
  );
}
