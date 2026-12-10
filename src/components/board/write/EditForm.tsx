"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { updatePostAction } from "@/app/board/actions";
import { Button } from "@/components/ui/Button";
import { failure } from "@/lib/board/action-errors";
import type { ActionFailure } from "@/lib/board/action-types";
import { boardPostPath } from "@/lib/board/constants";
import { loginHref } from "@/lib/board/login-href";
import { getCategoryLabel, getPromptLabel } from "@/lib/board/format";
import type { EditablePost } from "@/lib/board/edit-source";
import {
  firstErrorField,
  validateEdit,
  type WriteField,
  type WriteFieldErrors,
} from "@/lib/board/write-schema";
import { BodyField } from "./BodyField";
import { insertFormat, insertImage, type FormatKind } from "./editor-format";
import { TitleField } from "./TitleField";

interface EditFormProps {
  post: EditablePost;
}

interface FormValues {
  readonly title: string;
  readonly body: string;
}

const FIELD_IDS: Record<WriteField, string> = {
  category: "write-category",
  title: "write-title",
  body: "write-body",
};

function isRedirectSignal(error: unknown): boolean {
  const digest =
    typeof error === "object" && error !== null ? (error as { digest?: unknown }).digest : undefined;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/**
 * 글 수정 폼. 분류는 바꿀 수 없어 글자로만 보여 주고, 제목·내용만 고친다.
 * 저장하면 서버가 글 상세로 보내며(DB가 '수정됨' 시각을 남긴다), 실패하면 입력을 그대로 두고 이유를 알려 준다.
 */
export function EditForm({ post }: EditFormProps) {
  const [values, setValues] = useState<FormValues>({ title: post.title, body: post.body });
  const [errors, setErrors] = useState<WriteFieldErrors>({});
  const [serverError, setServerError] = useState<{ message: string; needsLogin: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);

  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    const el = bodyRef.current;
    if (!selection || !el) return;
    pendingSelection.current = null;
    el.focus();
    el.setSelectionRange(selection.start, selection.end);
  }, [values.body]);

  function setField(field: "title" | "body", value: string): void {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleInsertImage(url: string): void {
    const el = bodyRef.current;
    if (!el) return;
    const next = insertImage(el.value, el.selectionStart, el.selectionEnd, url);
    pendingSelection.current = { start: next.selectionStart, end: next.selectionEnd };
    setField("body", next.text);
  }

  function handleFormat(kind: FormatKind): void {
    const el = bodyRef.current;
    if (!el) return;
    const next = insertFormat(el.value, el.selectionStart, el.selectionEnd, kind);
    pendingSelection.current = { start: next.selectionStart, end: next.selectionEnd };
    setField("body", next.text);
  }

  function showFailure(result: ActionFailure): void {
    setErrors(result.fieldErrors ?? {});
    setServerError(result.fieldErrors ? null : { message: result.message, needsLogin: result.error === "login" });
    const first = result.fieldErrors ? firstErrorField(result.fieldErrors) : undefined;
    if (first) document.getElementById(FIELD_IDS[first])?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (pending || submitting.current) return;
    const result = validateEdit(values);
    if (!result.ok) {
      setErrors(result.errors);
      setServerError(null);
      const first = firstErrorField(result.errors);
      if (first) document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    setErrors({});
    setServerError(null);
    submitting.current = true;
    startTransition(async () => {
      try {
        const failed = await updatePostAction({ postId: post.id, ...result.data });
        if (failed && !failed.ok) showFailure(failed);
      } catch (error: unknown) {
        // 서버 액션의 redirect는 클라이언트에서 예외로 돌아온다. 저장 성공이므로 오류로 보이면 안 된다.
        if (!isRedirectSignal(error)) showFailure(failure("failed"));
      } finally {
        submitting.current = false;
      }
    });
  }

  const errorCount = Object.keys(errors).length;
  const alertText = errorCount
    ? `입력을 확인해 주세요. 고쳐야 할 항목이 ${errorCount}개 있어요.`
    : (serverError?.message ?? null);

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5" aria-label="게시판 글 수정">
      <div
        role="alert"
        className={
          alertText
            ? "rounded-[10px] bg-error-weak px-4 py-3 text-label font-bold text-error-strong"
            : "sr-only"
        }
      >
        {alertText}
        {!errorCount && serverError?.needsLogin ? (
          <>
            {" "}
            <Link href={loginHref(`${boardPostPath(post.id)}/edit`)} className="underline underline-offset-4">
              로그인하기
            </Link>
          </>
        ) : null}
      </div>
      <div className="w-full sm:w-1/2">
        <p className="text-label font-medium text-text-primary">분류</p>
        <p className="mt-1.5 rounded-xl border border-border-default bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
          {getCategoryLabel(post.category)}
        </p>
        <p className="mt-1.5 text-caption text-text-tertiary">분류는 글을 올린 뒤에는 바꿀 수 없어요.</p>
      </div>
      <TitleField value={values.title} error={errors.title} onChange={(v) => setField("title", v)} />
      <BodyField
        value={values.body}
        error={errors.body}
        textareaRef={bodyRef}
        promptLabel={getPromptLabel(post.category)}
        onChange={(v) => setField("body", v)}
        onFormat={handleFormat}
        onInsertImage={handleInsertImage}
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <Button href={boardPostPath(post.id)} variant="secondary" className="order-last w-full md:order-none md:w-auto">
          취소
        </Button>
        <span aria-hidden="true" className="hidden flex-1 md:block" />
        <Button type="submit" variant="dark" className="flex-1 md:flex-none" disabled={pending}>
          {pending ? "저장하는 중…" : "수정 저장"}
        </Button>
      </div>
    </form>
  );
}
