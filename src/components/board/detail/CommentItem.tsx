import { cn } from "@/components/ui/cn";
import type { BoardComment } from "@/lib/board/schema";
import { StaffBadge } from "../StaffBadge";
import { CommentActions } from "./CommentActions";
import { splitCommentDate } from "./comment-tree";

interface CommentItemProps {
  comment: BoardComment;
  /** 대댓글이면 들여쓰기와 ↳ 표시 */
  isReply?: boolean;
  /** 지금 보는 사람이 로그인했는지, 이 댓글을 이미 추천했는지 */
  loggedIn?: boolean;
  liked?: boolean;
  /** 댓글이 달린 글 id(답글 입력이 같은 글에 단다) */
  postId: number;
  /** 내 댓글이면 삭제를 보인다 */
  isMine?: boolean;
}

/** 댓글 한 건. 운영진이면 '운영진', 글쓴이 본인 댓글에는 '글쓴이' 태그. 안쪽 <li>가 이 요소를 감싼다. */
export function CommentItem({
  comment,
  isReply = false,
  loggedIn = false,
  liked = false,
  postId,
  isMine = false,
}: CommentItemProps) {
  const { date, time } = splitCommentDate(comment.postedAt);
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 border-t border-border-default py-3.5 text-text-primary md:gap-2 md:py-[18px]",
        isReply ? "pl-11 pr-5 md:pl-10 md:pr-0" : "px-5 md:px-0",
      )}
    >
      <div className="flex items-center gap-1.5 md:gap-2">
        {isReply ? (
          <span aria-hidden="true" className="text-[0.8125rem] text-text-tertiary md:text-[0.875rem]">
            ↳
          </span>
        ) : null}
        <p className="text-[0.8125rem] font-bold md:text-[0.875rem]">{comment.author}</p>
        {comment.isStaff ? <StaffBadge /> : null}
        {comment.isPostAuthor ? (
          <span className="rounded-[4px] border border-border-strong px-[5px] py-px text-[0.625rem] font-medium leading-[1.4] text-text-secondary md:px-1.5 md:text-[0.6875rem]">
            글쓴이
          </span>
        ) : null}
        <time dateTime={comment.postedAt} className="text-[0.6875rem] text-text-tertiary md:text-[0.75rem]">
          {date ? <span className="hidden md:inline">{date} </span> : null}
          {time}
        </time>
      </div>
      <div className="flex flex-col gap-1.5 text-[0.875rem] leading-[1.6] md:text-[0.9375rem] md:leading-[1.65]">
        {comment.body.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <CommentActions
        commentId={comment.id}
        postId={postId}
        likes={comment.likes}
        loggedIn={loggedIn}
        liked={liked}
        isMine={isMine}
        canReply={!isReply}
      />
    </div>
  );
}
