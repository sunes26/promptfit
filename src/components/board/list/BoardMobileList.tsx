import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { boardPostPath, formatBoardDate, formatCount, getCategoryLabel } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";
import { StaffBadge } from "../StaffBadge";

function MetaLine({ post, now }: { post: BoardPost; now: string }) {
  const notice = post.category === "notice";
  const items: ReactNode[] = [
    <span key="c" className={cn("font-bold", notice ? "text-accent-strong" : "text-text-secondary")}>
      {getCategoryLabel(post.category)}
    </span>,
    <span key="a" className="inline-flex items-center gap-1">
      {post.author}
      {post.isStaff ? <StaffBadge /> : null}
    </span>,
    <span key="d">{formatBoardDate(post.postedAt, now)}</span>,
    <span key="v">조회 {formatCount(post.views)}</span>,
  ];
  if (!notice) items.push(<span key="l">추천 {formatCount(post.likes)}</span>);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.75rem] text-text-tertiary">
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
          )}
          {item}
        </Fragment>
      ))}
    </p>
  );
}

/** 모바일(md 미만) 2줄 행: 제목+댓글 수 / 분류·글쓴이·날짜·조회·추천. */
export function BoardMobileList({
  notices,
  posts,
  now,
}: {
  notices: readonly BoardPost[];
  posts: readonly BoardPost[];
  /** 서버가 요청 시점에 만든 'YYYY-MM-DDTHH:mm'(KST). */
  now: string;
}) {
  return (
    <ul className="md:hidden">
      {[...notices, ...posts].map((post) => (
        <li
          key={post.id}
          className={cn(
            "flex flex-col gap-1.5 border-b border-border-default py-3.5",
            post.category === "notice" && "-mx-5 bg-bg-surface px-5",
          )}
        >
          <div className="flex items-start gap-1.5">
            <Link
              href={boardPostPath(post.id)}
              className={cn(
                "min-w-0 flex-1 text-[0.9375rem] leading-[1.4] text-text-primary",
                post.category === "notice" ? "font-bold" : "font-medium",
              )}
            >
              {post.title}
            </Link>
            {post.commentCount > 0 && (
              <span
                aria-label={`댓글 ${post.commentCount}개`}
                className="shrink-0 text-[0.875rem] font-bold text-accent-strong"
              >
                {post.commentCount}
              </span>
            )}
          </div>
          <MetaLine post={post} now={now} />
        </li>
      ))}
    </ul>
  );
}
