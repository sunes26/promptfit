"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCommentAction, toggleCommentLikeAction } from "@/app/board/actions";
import { cn } from "@/components/ui/cn";
import { formatCount } from "@/lib/board/format";
import { ACTION_ACTIVE, ACTION_BUTTON_SMALL, ACTION_IDLE } from "./action-styles";
import { CommentForm } from "./CommentForm";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { LoginLink } from "./LoginLink";
import { GENERIC_FAILURE, type Notice } from "./notice";
import { ReportButton } from "./ReportButton";
import { useOptimisticToggle } from "./useOptimisticToggle";

interface CommentActionsProps {
  commentId: number;
  /** 어느 글의 댓글인지(답글을 같은 글에 단다) */
  postId: number;
  /** 서버가 센 추천 수(내 추천 포함) */
  likes: number;
  loggedIn: boolean;
  /** 지금 보는 사람이 이미 추천한 댓글인지 */
  liked: boolean;
  /** 내 댓글이면 삭제를 보인다 */
  isMine?: boolean;
  /** 최상위 댓글만 답글을 받을 수 있다(한 단계) */
  canReply?: boolean;
}

const TEXT_BUTTON =
  "text-[0.75rem] text-text-tertiary underline underline-offset-4 hover:text-text-secondary";

/** 댓글 아래 한 줄: 추천 · 답글 · 삭제(내 댓글) · 신고. 추천은 낙관적으로 바꾸고 실패하면 되돌린다. */
export function CommentActions({
  commentId,
  postId,
  likes,
  loggedIn,
  liked: initiallyLiked,
  isMine = false,
  canReply = false,
}: CommentActionsProps) {
  const router = useRouter();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const { active, toggle } = useOptimisticToggle({
    initial: initiallyLiked,
    loggedIn,
    loginText: "로그인하면 추천할 수 있어요.",
    run: async () => {
      const result = await toggleCommentLikeAction(commentId);
      return result.ok ? { ok: true, active: result.liked } : result;
    },
    onNotice: setNotice,
  });
  const count = Math.max(0, likes + (active ? 1 : 0) - (initiallyLiked ? 1 : 0));

  function toggleReply(): void {
    if (!loggedIn) {
      setNotice({ text: "로그인하면 답글을 남길 수 있어요.", login: true });
      return;
    }
    setNotice(null);
    setReplyOpen((open) => !open);
  }

  function closeDelete(): void {
    if (deleting) return;
    setDeleteOpen(false);
    setDeleteError(null);
  }

  function confirmDelete(): void {
    if (deleting) return;
    setDeleteError(null);
    startDelete(async () => {
      try {
        const result = await deleteCommentAction(commentId);
        if (result.ok) {
          setDeleteOpen(false);
          router.refresh();
        } else {
          setDeleteError(result.message);
        }
      } catch {
        setDeleteError(GENERIC_FAILURE);
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-pressed={active}
          onClick={() => void toggle()}
          className={cn(ACTION_BUTTON_SMALL, active ? ACTION_ACTIVE : ACTION_IDLE)}
        >
          추천 {formatCount(count)}
        </button>
        {canReply ? (
          <button type="button" aria-expanded={replyOpen} onClick={toggleReply} className={TEXT_BUTTON}>
            답글
          </button>
        ) : null}
        {isMine ? (
          <button type="button" onClick={() => setDeleteOpen(true)} className={TEXT_BUTTON}>
            삭제
          </button>
        ) : null}
        <ReportButton targetType="comment" targetId={commentId} loggedIn={loggedIn} />
      </div>
      <p
        role="status"
        aria-live="polite"
        className={cn("text-[0.75rem] text-text-secondary", !notice && "hidden")}
      >
        {notice?.text}
        {notice?.login ? (
          <>
            {" "}
            <LoginLink />
          </>
        ) : null}
      </p>
      {replyOpen ? (
        <div className="w-full">
          <CommentForm
            postId={postId}
            loggedIn={loggedIn}
            parentId={commentId}
            onDone={() => setReplyOpen(false)}
            onCancel={() => setReplyOpen(false)}
          />
        </div>
      ) : null}
      {isMine ? (
        <DeleteConfirmModal
          open={deleteOpen}
          onClose={closeDelete}
          onConfirm={confirmDelete}
          title="이 댓글을 삭제할까요?"
          description="삭제한 댓글은 되돌릴 수 없어요. 답글이 달려 있으면 ‘삭제된 댓글입니다’로 남아요."
          pending={deleting}
          error={deleteError}
        />
      ) : null}
    </div>
  );
}
