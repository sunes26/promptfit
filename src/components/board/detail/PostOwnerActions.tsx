"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deletePostAction } from "@/app/board/actions";
import { boardEditPath } from "@/lib/board/constants";
import { DeleteConfirmModal } from "./DeleteConfirmModal";
import { GENERIC_FAILURE } from "./notice";

interface PostOwnerActionsProps {
  postId: number;
}

const LINK =
  "inline-flex min-h-11 items-center rounded-control border border-border-strong bg-bg-card px-4 text-[0.8125rem] font-medium text-text-primary hover:bg-bg-surface";

function isRedirectSignal(error: unknown): boolean {
  const digest =
    typeof error === "object" && error !== null ? (error as { digest?: unknown }).digest : undefined;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/** 내 글에만 보이는 수정·삭제. 삭제는 확인 창을 거치고, 성공하면 서버가 목록으로 보낸다. */
export function PostOwnerActions({ postId }: PostOwnerActionsProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close(): void {
    if (pending) return;
    setOpen(false);
    setError(null);
  }

  function confirm(): void {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await deletePostAction(postId);
        if (result && !result.ok) setError(result.message);
      } catch (failure: unknown) {
        // 서버 액션의 redirect는 클라이언트에서 예외로 돌아온다. 삭제 성공이므로 오류로 보이면 안 된다.
        if (!isRedirectSignal(failure)) setError(GENERIC_FAILURE);
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={boardEditPath(postId)} className={LINK}>
          수정
        </Link>
        <button type="button" onClick={() => setOpen(true)} className={LINK}>
          삭제
        </button>
      </div>
      <DeleteConfirmModal
        open={open}
        onClose={close}
        onConfirm={confirm}
        title="이 글을 삭제할까요?"
        description="삭제한 글은 되돌릴 수 없어요. 달린 댓글도 함께 볼 수 없게 돼요."
        pending={pending}
        error={error}
      />
    </>
  );
}
