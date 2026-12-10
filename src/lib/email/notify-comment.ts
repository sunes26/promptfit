import "server-only";

import { boardPostPath } from "@/lib/board/constants";
import { sentRecently } from "./deliveries";
import { dispatch, type DispatchSummary, type EmailContext, type PlannedEmail } from "./dispatch";
import { optedInProfiles, resolveRecipients } from "./recipients";
import { renderCommentEmail } from "./templates";

/**
 * 댓글 알림. 받는 사람: 글 작성자(최상위 댓글) 또는 부모 댓글 작성자(답글).
 * 제외: 댓글 쓴 본인, 알림을 끈 회원, 탈퇴 회원, 숨김·삭제된 글/댓글, 같은 글 1시간 안에 이미 알린 회원.
 */

const COOLDOWN_MS = 60 * 60 * 1000;
const LOOKBACK_MS = 2 * 60 * 1000;

interface CommentRow {
  readonly id: number;
  readonly post_id: number;
  readonly author_id: string;
  readonly parent_id: number | null;
  readonly body: string;
  readonly status: string;
  readonly created_at: string;
}

const KST_LABEL = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export interface CommentEvent {
  readonly postId: number;
  readonly authorId: string;
}

async function findNewComment(ctx: EmailContext, event: CommentEvent, now: Date): Promise<CommentRow | null> {
  const { data, error } = await ctx.db
    .from("board_comments")
    .select("id, post_id, author_id, parent_id, body, status, created_at")
    .eq("post_id", event.postId)
    .eq("author_id", event.authorId)
    .gte("created_at", new Date(now.getTime() - LOOKBACK_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`comment lookup failed: ${error.code ?? "unknown"}`);
  const row = (data ?? [])[0] as CommentRow | undefined;
  return row && row.status === "visible" ? row : null;
}

async function targetUserId(ctx: EmailContext, comment: CommentRow): Promise<{ userId: string; title: string; isReply: boolean } | null> {
  const { data: post, error } = await ctx.db
    .from("board_posts")
    .select("id, title, author_id, status")
    .eq("id", comment.post_id)
    .maybeSingle();
  if (error) throw new Error(`post lookup failed: ${error.code ?? "unknown"}`);
  if (!post || post.status !== "visible") return null;
  if (comment.parent_id === null) return { userId: post.author_id as string, title: post.title as string, isReply: false };
  const { data: parent, error: parentError } = await ctx.db
    .from("board_comments")
    .select("author_id, status")
    .eq("id", comment.parent_id)
    .maybeSingle();
  if (parentError) throw new Error(`parent lookup failed: ${parentError.code ?? "unknown"}`);
  if (!parent || parent.status !== "visible") return null;
  return { userId: parent.author_id as string, title: post.title as string, isReply: true };
}

async function nicknameOf(ctx: EmailContext, userId: string): Promise<string> {
  const { data } = await ctx.db.from("profiles").select("nickname").eq("id", userId).maybeSingle();
  return typeof data?.nickname === "string" ? data.nickname : "회원";
}

/** 댓글 하나에 대한 알림을 계획한다(보낼 게 없으면 빈 배열). */
export async function planCommentEmails(ctx: EmailContext, event: CommentEvent, now: Date): Promise<readonly PlannedEmail[]> {
  const comment = await findNewComment(ctx, event, now);
  if (!comment) return [];
  const target = await targetUserId(ctx, comment);
  if (!target || target.userId === comment.author_id) return [];

  const opted = await optedInProfiles(ctx.db, "notify_comment", [target.userId]);
  if (opted.length === 0) return [];
  const keyPrefix = `comment:${comment.post_id}:`;
  if (await sentRecently(ctx.db, { userId: target.userId, kind: "comment", keyPrefix, since: new Date(now.getTime() - COOLDOWN_MS) })) {
    return [];
  }
  const [recipient] = await resolveRecipients(ctx.db, opted);
  if (!recipient) return [];

  const commenter = await nicknameOf(ctx, comment.author_id);
  const postUrl = `${ctx.siteUrl}${boardPostPath(comment.post_id)}`;
  return [
    {
      owner: { userId: recipient.userId },
      to: recipient.email,
      kind: "comment",
      dedupeKey: `${keyPrefix}${comment.id}:${recipient.userId}`,
      render: (links) =>
        renderCommentEmail(
          {
            postTitle: target.title,
            commenterNickname: commenter,
            commentBody: comment.body,
            commentedAtLabel: KST_LABEL.format(new Date(comment.created_at)),
            postUrl,
            isReply: target.isReply,
          },
          links,
        ),
    },
  ];
}

export async function notifyNewComment(ctx: EmailContext, event: CommentEvent, now: Date = new Date()): Promise<DispatchSummary> {
  const plans = await planCommentEmails(ctx, event, now);
  return dispatch(ctx, plans, "comment");
}
