import type { BoardComment } from "@/lib/board/schema";

/**
 * 댓글 한 묶음. comment가 null이면 부모 댓글이 삭제(또는 숨김)돼 볼 수 없는 자리표시다.
 * 자리표시는 '삭제된 댓글입니다'로 그리고 대댓글은 그대로 남긴다.
 */
export interface CommentNode {
  /** 자리표시면 null */
  comment: BoardComment | null;
  /** 부모 댓글 id. 자리표시도 원래 부모 id를 가진다(목록 key용) */
  parentId: number;
  replies: readonly BoardComment[];
}

/**
 * 댓글을 한 단계 대댓글 구조로 묶는다. 원래 순서를 지킨다.
 * - 부모가 응답에 없는 대댓글(부모가 삭제·숨김)은 부모 id별 자리표시 아래에 모은다.
 * - 부모가 있어도 그 부모가 대댓글이면(한 단계만 허용) 일반 댓글로 올린다.
 */
export function buildCommentTree(comments: readonly BoardComment[]): CommentNode[] {
  const byId = new Map(comments.map((c) => [c.id, c]));
  const isRoot = (c: BoardComment) => c.replyTo === undefined || byId.get(c.replyTo)?.replyTo !== undefined;
  const nodes = new Map<number, { comment: BoardComment | null; parentId: number; replies: BoardComment[] }>();
  for (const c of comments) {
    if (c.replyTo === undefined) {
      nodes.set(c.id, { comment: c, parentId: c.id, replies: [] });
    } else if (!byId.has(c.replyTo)) {
      const node = nodes.get(c.replyTo) ?? { comment: null, parentId: c.replyTo, replies: [] };
      node.replies.push(c);
      nodes.set(c.replyTo, node);
    } else if (isRoot(c)) {
      nodes.set(c.id, { comment: c, parentId: c.id, replies: [] });
    } else {
      nodes.get(c.replyTo)?.replies.push(c);
    }
  }
  return [...nodes.values()];
}

const DATE_TIME = /^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})$/;

/** "2026-12-09T09:58" → { date: "12.09", time: "09:58" }. 형식이 다르면 원문을 그대로 돌려준다. */
export function splitCommentDate(postedAt: string): { date: string; time: string } {
  const match = DATE_TIME.exec(postedAt);
  return match ? { date: `${match[1]}.${match[2]}`, time: match[3] } : { date: "", time: postedAt };
}
