import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { boardPostPath, formatBoardDate, formatCount, getCategoryLabel } from "@/lib/board";
import type { BoardPost } from "@/lib/board/schema";
import { StaffBadge } from "../StaffBadge";

const CELL = "px-1.5 py-[17px] align-middle";

export function BoardTableRow({ post, now }: { post: BoardPost; now: string }) {
  const notice = post.category === "notice";
  return (
    <tr className={cn("border-b border-border-default", notice && "bg-bg-surface")}>
      <td
        className={cn(
          CELL,
          "pl-4 text-[0.8125rem]",
          notice ? "font-bold text-accent-strong" : "font-medium text-text-secondary",
        )}
      >
        {getCategoryLabel(post.category)}
      </td>
      <td className={CELL}>
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={boardPostPath(post.id)}
            className={cn(
              "min-w-0 truncate text-[0.9375rem] text-text-primary hover:underline",
              notice ? "font-bold" : "font-medium",
            )}
          >
            {post.title}
          </Link>
          {post.commentCount > 0 && (
            <span
              aria-label={`댓글 ${post.commentCount}개`}
              className="shrink-0 text-[0.8125rem] font-bold text-accent-strong"
            >
              {post.commentCount}
            </span>
          )}
        </div>
      </td>
      <td
        className={cn(
          CELL,
          "text-[0.8125rem]",
          notice ? "font-medium text-text-primary" : "text-text-secondary",
        )}
      >
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate">{post.author}</span>
          {post.isStaff ? <StaffBadge /> : null}
        </span>
      </td>
      <td className={cn(CELL, "text-center text-[0.75rem] text-text-tertiary")}>
        {formatBoardDate(post.postedAt, now)}
      </td>
      <td className={cn(CELL, "text-right text-[0.75rem] text-text-tertiary")}>{formatCount(post.views)}</td>
      <td
        className={cn(
          CELL,
          "pr-4 text-right text-[0.75rem]",
          notice ? "text-text-tertiary" : "font-medium text-text-secondary",
        )}
      >
        {notice ? "–" : formatCount(post.likes)}
      </td>
    </tr>
  );
}
