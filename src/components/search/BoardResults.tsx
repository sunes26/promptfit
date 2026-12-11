import Link from "next/link";
import { ArrowRight, MessageCircle, PencilLine } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { BOARD_WRITE_PATH } from "@/lib/board/constants";
import { boardListHref } from "@/lib/board/search-params";
import type { BoardSearchItem, BoardSearchState } from "@/lib/search/board-results";
import { Marked } from "./Marked";

export const BOARD_GROUP_ID = "result-board";

export interface BoardResultsProps {
  /** 사용자가 입력한 검색어(강조·모두 보기 링크에 쓴다) */
  query: string;
  state: BoardSearchState;
}

const GROUP_TITLE = "text-caption font-bold text-text-secondary";
const CARD =
  "flex flex-col gap-1.5 rounded-[16px] border border-border-default bg-bg-card px-4 py-4 hover:border-border-strong focus-visible:border-accent md:px-6 md:py-5";

function Dot() {
  return (
    <span aria-hidden="true" className="text-text-disabled">
      ·
    </span>
  );
}

/** 게시판 결과 한 줄(시안 162:642). 글 종류는 배지가 아니라 회색 보조 글자. 강조는 글자를 쪼개 <mark>로만 감싼다. */
function BoardResultItem({ item, query }: { item: BoardSearchItem; query: string }) {
  return (
    <li>
      <Link href={item.href} prefetch={false} data-result="" className={CARD}>
        <span className="text-label text-text-tertiary">{item.category}</span>
        <span className="text-body font-bold text-text-primary">
          <Marked text={item.title} query={query} />
        </span>
        {item.snippet ? (
          <span className="line-clamp-1 text-body-sm text-text-secondary md:line-clamp-2">
            <Marked text={item.snippet} query={query} />
          </span>
        ) : null}
        <span className="flex flex-wrap items-center gap-1.5 text-label">
          <span className="font-medium text-text-meta">{item.author}</span>
          <Dot />
          <span className="inline-flex items-center gap-[3px] text-text-tertiary">
            <MessageCircle aria-hidden="true" strokeWidth={1.75} className="size-[13px]" />
            댓글 {item.commentCount}
          </span>
          <Dot />
          <span className="text-text-tertiary">{item.date}</span>
        </span>
      </Link>
    </li>
  );
}

function GroupHeading({ count, preview }: { count: number | null; preview?: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 id={BOARD_GROUP_ID} className={GROUP_TITLE}>
        게시판
        {count === null ? null : (
          <>
            {" "}
            <span className="tabular-nums">{count}</span>개
          </>
        )}
      </h3>
      {preview ? <span className="text-label text-text-tertiary">최근 글 {preview}개</span> : null}
    </div>
  );
}

function BoardEmptyBox({ query }: { query: string }) {
  return (
    <div className="mt-3 flex flex-col gap-3 rounded-[16px] bg-bg-surface px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6 md:py-5">
      <div>
        <p className="text-body-sm font-bold text-text-primary">
          게시판에는 &apos;{query}&apos; 글이 아직 없어요
        </p>
        <p className="mt-0.5 text-caption text-text-secondary">직접 물어보면 써 본 사람들이 답해 줘요.</p>
      </div>
      <Link
        href={BOARD_WRITE_PATH}
        prefetch={false}
        className={buttonClasses("secondary", "md", false, "shrink-0")}
      >
        <PencilLine aria-hidden="true" strokeWidth={1.75} className="size-4" />
        게시판에 질문하기
      </Link>
    </div>
  );
}

function BoardSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        게시판 글을 찾는 중이에요.
      </p>
      <div aria-hidden="true" className="mt-3 flex flex-col gap-3">
        {[0, 1].map((n) => (
          <div key={n} className="h-[118px] rounded-[16px] bg-bg-surface motion-safe:animate-pulse" />
        ))}
      </div>
    </>
  );
}

/**
 * 통합 검색 결과 끝의 게시판 묶음(시안 58·59). 다른 결과와 달리 서버에서 따로 받는다.
 * 쓸 수 없으면(설정 없음·실패·요청 한도) 아무것도 그리지 않는다.
 */
export function BoardResults({ query, state }: BoardResultsProps) {
  if (state.status === "idle" || state.status === "unavailable") return null;

  if (state.status === "loading") {
    return (
      <section aria-labelledby={BOARD_GROUP_ID}>
        <GroupHeading count={null} />
        <BoardSkeleton />
      </section>
    );
  }

  const { total, items } = state;
  return (
    <section aria-labelledby={BOARD_GROUP_ID}>
      <GroupHeading count={total} preview={items.length > 0 ? items.length : undefined} />
      {total === 0 || items.length === 0 ? (
        <BoardEmptyBox query={query} />
      ) : (
        <>
          <ul className="mt-3 flex flex-col gap-3">
            {items.map((item) => (
              <BoardResultItem key={item.id} item={item} query={query} />
            ))}
          </ul>
          <Link
            href={boardListHref({ q: query })}
            prefetch={false}
            data-result=""
            className={buttonClasses("secondary", "md", false, "mt-3 w-full rounded-control")}
          >
            <span className="hidden md:inline">
              게시판에서 &apos;{query}&apos; 글 <span className="tabular-nums">{total}</span>개 모두 보기
            </span>
            <span className="md:hidden">
              게시판 글 <span className="tabular-nums">{total}</span>개 모두 보기
            </span>
            <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
          </Link>
        </>
      )}
    </section>
  );
}
