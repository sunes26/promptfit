"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createPostAction } from "@/app/board/actions";
import { failure } from "@/lib/board/action-errors";
import type { ActionFailure } from "@/lib/board/action-types";
import { BOARD_WRITE_PATH } from "@/lib/board/constants";
import { getPromptLabel } from "@/lib/board/format";
import { loginHref } from "@/lib/board/login-href";
import {
  EMPTY_WRITE_VALUES,
  firstErrorField,
  validateWrite,
  type WriteField,
  type WriteFieldErrors,
  type WriteFormValues,
} from "@/lib/board/write-schema";
import { BodyField } from "./BodyField";
import { CategoryField } from "./CategoryField";
import { clearDraft, loadDraft, saveDraft } from "./draft-storage";
import { insertFormat, insertImage, type FormatKind } from "./editor-format";
import { SaveStatus, type SaveStatusKind } from "./SaveStatus";
import { TitleField } from "./TitleField";
import { WriteActions } from "./WriteActions";

const FIELD_IDS: Record<WriteField, string> = {
  category: "write-category",
  title: "write-title",
  body: "write-body",
};

function focusField(field: WriteField): void {
  document.getElementById(FIELD_IDS[field])?.focus();
}

interface WriteFormProps {
  /** false면 서버에 저장할 수 없는 환경(Supabase 설정 없음). 등록을 막고 안내한다. */
  canSubmit?: boolean;
}

interface ServerError {
  readonly message: string;
  readonly needsLogin: boolean;
}

function isRedirectSignal(error: unknown): boolean {
  const digest =
    typeof error === "object" && error !== null ? (error as { digest?: unknown }).digest : undefined;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

export function WriteForm({ canSubmit = true }: WriteFormProps) {
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<ServerError | null>(null);
  const [values, setValues] = useState<WriteFormValues>(EMPTY_WRITE_VALUES);
  const [errors, setErrors] = useState<WriteFieldErrors>({});
  const [status, setStatus] = useState<SaveStatusKind>("idle");
  const submitting = useRef(false);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelection = useRef<{ start: number; end: number } | null>(null);

  // 이 브라우저에 남겨 둔 초안이 있으면 처음 한 번 불러온다(외부 저장소 → 상태 동기화).
  useEffect(() => {
    const draft = loadDraft();
    if (!draft) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 마운트 때 localStorage 값을 한 번 반영
    setValues(draft);
    setStatus("draft-restored");
  }, []);

  // 서식 삽입 뒤 커서·선택 영역을 되돌린다(값이 반영된 다음에만 가능).
  useLayoutEffect(() => {
    const selection = pendingSelection.current;
    const el = bodyRef.current;
    if (!selection || !el) return;
    pendingSelection.current = null;
    el.focus();
    el.setSelectionRange(selection.start, selection.end);
  }, [values.body]);

  function setField(field: WriteField, value: string): void {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setStatus("idle");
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

  function handleSaveDraft(): void {
    const result = saveDraft(values);
    setStatus(result === "saved" ? "draft-saved" : result === "empty" ? "draft-empty" : "draft-unavailable");
  }

  function showFailure(result: ActionFailure): void {
    setErrors(result.fieldErrors ?? {});
    setServerError(
      result.fieldErrors ? null : { message: result.message, needsLogin: result.error === "login" },
    );
    const first = result.fieldErrors ? firstErrorField(result.fieldErrors) : undefined;
    if (first) focusField(first);
  }

  /** 서버에 등록한다. 성공하면 서버 액션이 새 글로 redirect 하므로 여기서는 임시저장만 비운다. */
  function submitToServer(data: WriteFormValues): void {
    submitting.current = true;
    startTransition(async () => {
      // redirect로 화면이 바뀌면 이 함수로 돌아오지 않으므로 보내기 전에 비우고, 실패하면 되살린다.
      clearDraft();
      try {
        const result: ActionFailure | undefined = await createPostAction(data);
        if (result && !result.ok) {
          saveDraft(data);
          showFailure(result);
        }
      } catch (error: unknown) {
        // 서버 액션의 redirect는 클라이언트에서 예외로 돌아온다. 등록 성공이므로 초안을 되살리면 안 된다.
        if (isRedirectSignal(error)) return;
        saveDraft(data);
        showFailure(failure("failed"));
      } finally {
        submitting.current = false;
      }
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    // 더블클릭은 pending 상태가 다시 그려지기 전에 들어오므로, 즉시 바뀌는 ref로도 막는다.
    if (pending || submitting.current || !canSubmit) return;
    const result = validateWrite(values);
    if (!result.ok) {
      setErrors(result.errors);
      setServerError(null);
      setStatus("idle");
      const first = firstErrorField(result.errors);
      if (first) focusField(first);
      return;
    }
    setErrors({});
    setServerError(null);
    setStatus("idle");
    submitToServer(result.data);
  }

  const errorCount = Object.keys(errors).length;
  const alertText = errorCount
    ? `입력을 확인해 주세요. 고쳐야 할 항목이 ${errorCount}개 있어요.`
    : (serverError?.message ?? null);

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5" aria-label="게시판 글쓰기">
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
            <Link href={loginHref(BOARD_WRITE_PATH)} className="underline underline-offset-4">
              로그인하기
            </Link>
          </>
        ) : null}
      </div>
      {canSubmit ? null : (
        <p
          role="status"
          className="rounded-[10px] bg-warning-weak px-4 py-3 text-caption text-warning-strong"
        >
          지금은 글을 저장할 수 없어요. 작성한 내용은 이 브라우저에 임시저장만 할 수 있고, 게시판에는 올라가지
          않아요.
        </p>
      )}
      {/* 분류 하나만 남았으므로 모바일은 전폭, 넓은 화면에서는 절반 폭으로 둔다. */}
      <div className="w-full sm:w-1/2">
        <CategoryField
          value={values.category}
          error={errors.category}
          onChange={(v) => setField("category", v)}
        />
      </div>
      <TitleField value={values.title} error={errors.title} onChange={(v) => setField("title", v)} />
      <BodyField
        value={values.body}
        error={errors.body}
        textareaRef={bodyRef}
        promptLabel={getPromptLabel(values.category)}
        onChange={(v) => setField("body", v)}
        onFormat={handleFormat}
        onInsertImage={handleInsertImage}
      />
      <SaveStatus kind={status} />
      <WriteActions onSaveDraft={handleSaveDraft} pending={pending} submitDisabled={!canSubmit} />
    </form>
  );
}
