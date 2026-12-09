import Link from "next/link";
import { BOARD_BASE_PATH, BOARD_WRITE_PATH } from "@/lib/board";

const BASE = "inline-flex min-h-11 flex-1 items-center justify-center rounded-control px-4 text-[0.875rem] leading-none md:flex-none md:px-[22px]";

/** 목록 · 글쓰기. 모바일은 두 버튼이 반반, 데스크톱은 양끝. */
export function ListActions() {
  return (
    <div className="flex items-center gap-2 px-5 pb-9 pt-5 md:justify-between md:gap-2.5 md:px-0 md:pb-0 md:pt-6">
      <Link href={BOARD_BASE_PATH} className={`${BASE} border border-border-strong font-medium text-text-primary hover:bg-bg-surface md:px-[18px]`}>
        목록
      </Link>
      <Link href={BOARD_WRITE_PATH} className={`${BASE} bg-bg-inverse font-bold text-text-inverse hover:opacity-90`}>
        글쓰기
      </Link>
    </div>
  );
}
