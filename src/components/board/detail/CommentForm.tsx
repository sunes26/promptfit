"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { createCommentAction } from "@/app/board/actions";
import { COMMENT_BODY_MAX } from "@/lib/board/action-schemas";
import { LoginLink } from "./LoginLink";
import { GENERIC_FAILURE, type Notice } from "./notice";

interface CommentFormProps {
  postId: number;
  loggedIn: boolean;
}

/**
 * 댓글 입력. 로그인하지 않았으면 입력창 대신 로그인 안내를 보인다.
 * 등록에 성공하면 입력을 비우고 목록을 새로 불러온다. 실패하면 쓴 글을 그대로 둔다.
 */
export function CommentForm({ postId, loggedIn }: CommentFormProps) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, startTransition] = useTransition();
  const textareaId = useId();
  const noteId = useId();

  if (!loggedIn) {
    return (
      <p className="mt-6 rounded-button border border-border-default bg-bg-surface px-[18px] py-4 text-[0.875rem] text-text-secondary">
        댓글은 로그인하면 남길 수 있어요. <LoginLink />
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (pending) return;
    if (!body.trim()) {
      setNotice({ text: "댓글 내용을 적어 주세요." });
      return;
    }
    setNotice(null);
    startTransition(async () => {
      try {
        const result = await createCommentAction({ postId, body });
        if (result.ok) {
          setBody("");
          setNotice({ text: "댓글을 남겼어요." });
          router.refresh();
        } else {
          setNotice({ text: result.message, login: result.error === "login" });
        }
      } catch {
        setNotice({ text: GENERIC_FAILURE });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5 pt-6">
      <label htmlFor={textareaId} className="sr-only">
        댓글 쓰기
      </label>
      <textarea
        id={textareaId}
        aria-describedby={noteId}
        rows={3}
        maxLength={COMMENT_BODY_MAX}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder="댓글을 남겨 보세요. 개인정보는 가려 주세요."
        className="min-h-[84px] w-full resize-y rounded-button border border-border-input px-[18px] py-4 text-[0.875rem] leading-[1.6] text-text-primary placeholder:text-text-placeholder"
      />
      <div className="flex items-center justify-between gap-3">
        <p id={noteId} role="status" aria-live="polite" className="text-[0.8125rem] text-text-secondary">
          {notice?.text}
          {notice?.login ? (
            <>
              {" "}
              <LoginLink />
            </>
          ) : null}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 shrink-0 items-center rounded-control bg-bg-inverse px-[22px] text-[0.875rem] font-bold leading-none text-text-inverse hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "등록하는 중…" : "댓글 등록"}
        </button>
      </div>
    </form>
  );
}
