import Link from "next/link";
import { BOARD_BASE_PATH } from "@/lib/board/constants";

interface BoardSearchEmptyProps {
  q: string;
  /** 요청 한도에 걸렸으면 다시 시도까지 남은 초. 이때는 결과 없음 대신 기다려 달라고 안내한다. */
  retryAfter?: number;
}

/** 검색 결과가 없을 때(또는 검색을 너무 자주 해서 잠시 막혔을 때) 목록 자리에 보여 준다. */
export function BoardSearchEmpty({ q, retryAfter }: BoardSearchEmptyProps) {
  const limited = retryAfter !== undefined;
  return (
    <div
      role={limited ? "alert" : undefined}
      className="flex flex-col items-center gap-2.5 border-t-2 border-text-primary px-5 py-12 text-center md:py-16"
    >
      <p className="break-all text-[0.9375rem] font-bold text-text-primary md:text-base">
        {limited ? "검색을 너무 자주 했어요." : `‘${q}’에 맞는 글이 없어요.`}
      </p>
      <p className="text-[0.8125rem] text-text-secondary md:text-[0.875rem]">
        {limited
          ? `${retryAfter}초 뒤에 다시 검색해 주세요.`
          : "낱말을 줄이거나 다른 말로 찾아보세요. 제목과 본문에서 찾아요."}
      </p>
      <Link
        href={BOARD_BASE_PATH}
        className="text-[0.8125rem] font-medium text-accent underline underline-offset-2 md:text-[0.875rem]"
      >
        검색 지우고 전체 글 보기
      </Link>
    </div>
  );
}
