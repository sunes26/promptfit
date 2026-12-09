import type { BoardComment } from "@/lib/board/schema";

export interface CommentNode {
  comment: BoardComment;
  replies: readonly BoardComment[];
}

/**
 * 댓글을 한 단계 대댓글 구조로 묶는다. 원래 순서를 지키며, 부모를 찾을 수 없는 대댓글은 일반 댓글로 올린다.
 * (replyTo는 한 단계만 허용되므로 대댓글의 대댓글은 부모를 못 찾는 경우와 같게 일반 댓글로 취급한다.)
 */
export function buildCommentTree(comments: readonly BoardComment[]): CommentNode[] {
  const rootIds = new Set(comments.filter((c) => c.replyTo === undefined).map((c) => c.id));
  const isReply = (c: BoardComment) => c.replyTo !== undefined && rootIds.has(c.replyTo);
  return comments
    .filter((c) => !isReply(c))
    .map((comment) => ({
      comment,
      replies: comments.filter((c) => isReply(c) && c.replyTo === comment.id),
    }));
}

const DATE_TIME = /^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})$/;

/** "2026-12-09T09:58" → { date: "12.09", time: "09:58" }. 형식이 다르면 원문을 그대로 돌려준다. */
export function splitCommentDate(postedAt: string): { date: string; time: string } {
  const match = DATE_TIME.exec(postedAt);
  return match ? { date: `${match[1]}.${match[2]}`, time: match[3] } : { date: "", time: postedAt };
}
