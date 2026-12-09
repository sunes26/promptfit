import { formatCount } from "@/lib/board";
import type { BoardComment } from "@/lib/board/schema";
import { ANONYMOUS_VIEWER, type ViewerState } from "@/lib/board/viewer";
import { CommentItem } from "./CommentItem";
import { DeletedCommentItem } from "./DeletedCommentItem";
import { isMine } from "./is-mine";
import { buildCommentTree } from "./comment-tree";

interface CommentListProps {
  postId: number;
  comments: readonly BoardComment[];
  /** 글에 적힌 댓글 수(목록과 같은 숫자). 본문이 없는 댓글이 있으면 안내한다. */
  commentCount: number;
  viewer?: ViewerState;
}

/** 댓글 제목 + 목록. <ul>/<li> 구조이고 대댓글은 부모 <li> 안쪽 <ul>에 중첩한다. */
export function CommentList({ postId, comments, commentCount, viewer = ANONYMOUS_VIEWER }: CommentListProps) {
  const tree = buildCommentTree(comments);
  const itemProps = (comment: BoardComment) => ({
    comment,
    postId,
    loggedIn: viewer.loggedIn,
    liked: viewer.likedCommentIds.includes(comment.id),
    isMine: isMine(viewer, comment.authorId),
  });
  const hiddenCount = Math.max(0, commentCount - comments.length);
  return (
    <section aria-labelledby="board-comments-heading">
      <h2
        id="board-comments-heading"
        className="px-5 pb-2.5 pt-[26px] text-[1.0625rem] font-bold leading-none text-text-primary md:px-0 md:pb-3.5 md:pt-9 md:text-[1.125rem]"
      >
        댓글 <span className="text-accent">{formatCount(commentCount)}</span>
      </h2>
      {tree.length > 0 ? (
        <ul>
          {tree.map(({ comment, parentId, replies }) => (
            <li key={parentId}>
              {comment ? <CommentItem {...itemProps(comment)} /> : <DeletedCommentItem />}
              {replies.length > 0 ? (
                <ul>
                  {replies.map((reply) => (
                    <li key={reply.id}>
                      <CommentItem {...itemProps(reply)} isReply />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-border-default px-5 py-6 text-center text-[0.875rem] text-text-secondary md:px-0">
          {commentCount === 0 ? "아직 댓글이 없어요. 첫 댓글을 남겨 보세요." : "댓글 내용을 아직 불러오지 못했어요."}
        </p>
      )}
      {tree.length > 0 && hiddenCount > 0 ? (
        <p className="border-y border-border-default px-5 py-[13px] text-center text-[0.8125rem] font-medium text-text-secondary md:px-0 md:py-3.5">
          댓글 {formatCount(hiddenCount)}개는 아직 표시되지 않아요.
        </p>
      ) : (
        <div className="border-t border-border-default" />
      )}
    </section>
  );
}
