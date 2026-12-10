import Form from "next/form";
import { cn } from "@/components/ui/cn";
import Link from "next/link";
import { BOARD_BASE_PATH, BOARD_WRITE_PATH } from "@/lib/board/constants";
import { BOARD_SEARCH_MAX_LENGTH } from "@/lib/board/search-params";

const DESCRIPTION =
  "막힌 건 물어보고, 잘 먹힌 프롬프트는 나눠요. 글 쓰기 전에 오른쪽 이용 안내만 한 번 봐 주세요.";

interface BoardHeadProps {
  /** 지금 검색 중인 낱말. 검색 칸에 채워 둔다. */
  q?: string;
}

/** 제목·설명, 게시글 검색(GET /board?q=…), 글쓰기 버튼. 검색은 JS 없이도 일반 폼으로 동작한다. */
export function BoardHead({ q }: BoardHeadProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-3.5 pb-4 pt-6 md:flex-nowrap md:items-end md:pb-7 md:pt-11">
      <div className="min-w-0 flex-1">
        <h1 className="text-[1.625rem] font-bold leading-[1.3] text-text-primary md:text-[2rem]">게시판</h1>
        <p className="mt-2.5 hidden text-[0.9375rem] leading-normal text-text-secondary md:block">
          {DESCRIPTION}
        </p>
      </div>
      <Form
        action={BOARD_BASE_PATH}
        role="search"
        aria-label="게시글 검색"
        className="order-last w-full md:order-none md:w-[222px]"
      >
        <input
          // 다른 검색어로 이동하면 입력 칸도 새 값으로 다시 채운다.
          key={q ?? ""}
          type="search"
          name="q"
          defaultValue={q}
          maxLength={BOARD_SEARCH_MAX_LENGTH}
          enterKeyHint="search"
          aria-label="게시글 검색어"
          placeholder="게시글 검색"
          className={cn(
            "h-10 w-full rounded-[10px] bg-bg-surface px-4 text-[0.875rem] text-text-primary placeholder:text-text-placeholder focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
            q && "ring-[1.5px] ring-accent",
          )}
        />
        <button type="submit" className="sr-only">
          검색
        </button>
      </Form>
      <Link
        href={BOARD_WRITE_PATH}
        className="inline-flex shrink-0 items-center justify-center rounded-[10px] bg-bg-inverse px-4 py-[9px] text-[0.875rem] font-bold text-text-inverse md:px-5 md:py-[11px]"
      >
        글쓰기
      </Link>
    </div>
  );
}
