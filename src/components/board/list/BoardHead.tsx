import Link from "next/link";
import { BOARD_WRITE_PATH } from "@/lib/board";

const DESCRIPTION =
  "막힌 건 물어보고, 잘 먹힌 프롬프트는 나눠요. 글 쓰기 전에 오른쪽 이용 안내만 한 번 봐 주세요.";

export function BoardHead() {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-3.5 pb-4 pt-6 md:flex-nowrap md:items-end md:pb-7 md:pt-11">
      <div className="min-w-0 flex-1">
        <h1 className="text-[1.625rem] font-bold leading-[1.3] text-text-primary md:text-[2rem]">게시판</h1>
        <p className="mt-2.5 hidden text-[0.9375rem] leading-normal text-text-secondary md:block">
          {DESCRIPTION}
        </p>
      </div>
      {/* 검색 백엔드가 없어 동작하지 않는다. 눌러 볼 수 있는 척하지 않도록 비활성으로 둔다. */}
      <input
        type="search"
        disabled
        aria-label="게시글 검색 (준비 중)"
        title="게시글 검색은 준비 중이에요"
        placeholder="게시글 검색"
        className="order-last h-10 w-full cursor-not-allowed rounded-[10px] bg-bg-surface px-4 text-[0.875rem] text-text-primary placeholder:text-text-placeholder md:order-none md:w-[222px]"
      />
      <Link
        href={BOARD_WRITE_PATH}
        className="inline-flex shrink-0 items-center justify-center rounded-[10px] bg-bg-inverse px-4 py-[9px] text-[0.875rem] font-bold text-text-inverse md:px-5 md:py-[11px]"
      >
        글쓰기
      </Link>
    </div>
  );
}
