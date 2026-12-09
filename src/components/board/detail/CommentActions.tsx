"use client";

import { useState } from "react";
import { toggleCommentLikeAction } from "@/app/board/actions";
import { cn } from "@/components/ui/cn";
import { formatCount } from "@/lib/board";
import { ACTION_ACTIVE, ACTION_BUTTON_SMALL, ACTION_IDLE } from "./action-styles";
import { LoginLink } from "./LoginLink";
import type { Notice } from "./notice";
import { ReportButton } from "./ReportButton";
import { useOptimisticToggle } from "./useOptimisticToggle";

interface CommentActionsProps {
  commentId: number;
  /** 서버가 센 추천 수(내 추천 포함) */
  likes: number;
  loggedIn: boolean;
  /** 지금 보는 사람이 이미 추천한 댓글인지 */
  liked: boolean;
}

/** 댓글 아래 한 줄: 추천 · 신고. 추천은 낙관적으로 바꾸고 실패하면 되돌린다. */
export function CommentActions({ commentId, likes, loggedIn, liked: initiallyLiked }: CommentActionsProps) {
  const [notice, setNotice] = useState<Notice | null>(null);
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
        <ReportButton targetType="comment" targetId={commentId} loggedIn={loggedIn} />
      </div>
      <p role="status" aria-live="polite" className={cn("text-[0.75rem] text-text-secondary", !notice && "hidden")}>
        {notice?.text}
        {notice?.login ? (
          <>
            {" "}
            <LoginLink />
          </>
        ) : null}
      </p>
    </div>
  );
}
