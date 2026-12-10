"use client";

import { useState } from "react";
import { togglePostLikeAction, togglePostScrapAction } from "@/app/board/actions";
import { cn } from "@/components/ui/cn";
import { formatCount } from "@/lib/board/format";
import type { ViewerState } from "@/lib/board/viewer";
import { ACTION_ACTIVE, ACTION_BUTTON, ACTION_IDLE } from "./action-styles";
import { LoginLink } from "./LoginLink";
import type { Notice } from "./notice";
import { PostOwnerActions } from "./PostOwnerActions";
import { ReportButton } from "./ReportButton";
import { useOptimisticToggle } from "./useOptimisticToggle";

interface PostActionsProps {
  postId: number;
  /** 서버가 센 추천 수(내 추천 포함) */
  likes: number;
  title: string;
  viewer: Pick<ViewerState, "loggedIn" | "postLiked" | "postScrapped">;
  /** 내가 쓴 글이면 수정·삭제를 보인다(서버가 viewer.userId와 작성자를 비교해 넘긴다). */
  isOwner?: boolean;
}

/**
 * 추천 · 공유 · 스크랩 · 신고.
 * 추천·스크랩은 먼저 화면을 바꾸고 서버에 저장한 뒤, 실패하면 되돌리고 이유를 알려 준다.
 * 로그인하지 않았으면 누를 때 로그인 안내를 보인다. 공유는 기기 공유창 → 안 되면 주소 복사.
 */
export function PostActions({ postId, likes, title, viewer, isOwner = false }: PostActionsProps) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const like = useOptimisticToggle({
    initial: viewer.postLiked,
    loggedIn: viewer.loggedIn,
    loginText: "로그인하면 추천할 수 있어요.",
    run: async () => {
      const result = await togglePostLikeAction(postId);
      return result.ok ? { ok: true, active: result.liked } : result;
    },
    onNotice: setNotice,
  });
  const scrap = useOptimisticToggle({
    initial: viewer.postScrapped,
    loggedIn: viewer.loggedIn,
    loginText: "로그인하면 스크랩할 수 있어요.",
    run: async () => {
      const result = await togglePostScrapAction(postId);
      return result.ok ? { ok: true, active: result.scrapped } : result;
    },
    onNotice: setNotice,
  });
  const likeCount = Math.max(0, likes + (like.active ? 1 : 0) - (viewer.postLiked ? 1 : 0));

  async function handleShare() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      if (!navigator.clipboard?.writeText) throw new Error("공유·클립보드를 쓸 수 없는 환경이에요.");
      await navigator.clipboard.writeText(url);
      setNotice({ text: "글 주소를 복사했어요." });
    } catch (error) {
      // 사용자가 공유창을 닫은 것은 실패가 아니다.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice({ text: "공유하지 못했어요. 주소창의 주소를 직접 복사해 주세요." });
    }
  }

  return (
    <div className="border-y border-border-default px-5 py-4 md:px-0 md:py-5">
      <div className="flex items-center justify-center gap-2 md:gap-2.5">
        <button
          type="button"
          aria-pressed={like.active}
          onClick={() => void like.toggle()}
          className={cn(ACTION_BUTTON, like.active ? ACTION_ACTIVE : ACTION_IDLE)}
        >
          추천 {formatCount(likeCount)}
        </button>
        <button type="button" onClick={handleShare} className={cn(ACTION_BUTTON, ACTION_IDLE)}>
          공유
        </button>
        <button
          type="button"
          aria-pressed={scrap.active}
          onClick={() => void scrap.toggle()}
          className={cn(ACTION_BUTTON, scrap.active ? ACTION_ACTIVE : ACTION_IDLE)}
        >
          {scrap.active ? "스크랩됨" : "스크랩"}
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={cn("text-center text-[0.75rem] text-text-secondary", notice && "mt-3")}
      >
        {notice?.text}
        {notice?.login ? (
          <>
            {" "}
            <LoginLink />
          </>
        ) : null}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        {isOwner ? (
          <div className="mr-auto">
            <PostOwnerActions postId={postId} />
          </div>
        ) : null}
        <ReportButton targetType="post" targetId={postId} loggedIn={viewer.loggedIn} />
      </div>
    </div>
  );
}
