"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { track } from "@/lib/analytics";
import {
  ERROR_REPORT_MAX,
  ERROR_REPORT_MESSAGES as MSG,
  ERROR_REPORT_MIN,
  type ErrorReportCategory,
} from "@/lib/error-report-shared";
import { CategoryRadios } from "./ErrorReportCategories";

export interface ErrorReportModalProps {
  open: boolean;
  onClose: () => void;
  /** 제보하는 글의 제목 */
  guideTitle: string;
  /** 제보하는 글의 경로 (예: /guides/chatgpt/start) */
  path: string;
  /** 글의 마지막 확인일 (YYYY-MM-DD) */
  lastVerified: string;
}

type Status = "idle" | "sending" | "done";

interface ErrorBody {
  error?: { message?: unknown };
}

const PLACEHOLDER = "어느 단계에서 무엇이 다른지 적어 주세요. 예: 1단계에 [텍스트 복사] 메뉴가 안 보여요";

async function sendReport(payload: Record<string, string>): Promise<string | null> {
  try {
    const response = await fetch("/api/error-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) return null;
    const data = (await response.json().catch(() => ({}))) as ErrorBody;
    const message = data.error?.message;
    return typeof message === "string" && message ? message : MSG.server;
  } catch {
    return MSG.server;
  }
}

/** 정보 오류 제보 창. 이메일 같은 개인정보는 받지 않는다. */
export function ErrorReportModal({ open, onClose, guideTitle, path, lastVerified }: ErrorReportModalProps) {
  const [category, setCategory] = useState<ErrorReportCategory | "">("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [categoryError, setCategoryError] = useState("");
  const [textError, setTextError] = useState("");
  const [formError, setFormError] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // 보내기 버튼이 사라지므로 성공 문구로 초점을 옮긴다.
  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  function handleClose(): void {
    onClose();
    // 닫히는 전환이 끝난 뒤에 비운다.
    window.setTimeout(() => {
      setCategory("");
      setText("");
      setStatus("idle");
      setCategoryError("");
      setTextError("");
      setFormError("");
    }, 250);
  }

  function validate(): boolean {
    const length = text.trim().length;
    const nextCategory = category === "" ? MSG.category : "";
    const nextText = length < ERROR_REPORT_MIN ? MSG.tooShort : length > ERROR_REPORT_MAX ? MSG.tooLong : "";
    setCategoryError(nextCategory);
    setTextError(nextText);
    return nextCategory === "" && nextText === "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (status === "sending" || !validate() || category === "") return;
    setStatus("sending");
    setFormError("");
    const failure = await sendReport({
      path,
      lastVerified,
      category,
      text: text.trim(),
      website: honeypot.current?.value ?? "",
    });
    if (failure) {
      setFormError(failure);
      setStatus("idle");
      return;
    }
    track("error_report", { category });
    setStatus("done");
  }

  return (
    <Modal open={open} onClose={handleClose} title="정보 오류 제보">
      {status === "done" ? (
        <div className="flex flex-col items-start gap-3 py-2">
          <CheckCircle2 aria-hidden="true" size={32} strokeWidth={1.75} className="text-accent" />
          <h3 ref={doneRef} tabIndex={-1} className="text-h4 font-semibold text-text-primary outline-none">
            {MSG.success}
          </h3>
          <p role="status" className="text-body-sm text-text-secondary">
            제보를 보냈어요. 운영자가 확인 후 가이드에 반영해요.
          </p>
          <Button variant="secondary" onClick={handleClose} className="mt-2">
            닫기
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <p className="-mt-3 text-caption text-text-secondary">
            {guideTitle} · 마지막 확인 {lastVerified.replaceAll("-", ".")}
          </p>

          <CategoryRadios
            value={category}
            error={categoryError}
            onChange={(next) => {
              setCategory(next);
              setCategoryError("");
            }}
          />

          <div>
            <Textarea
              label="설명"
              required
              rows={3}
              maxLength={ERROR_REPORT_MAX}
              placeholder={PLACEHOLDER}
              value={text}
              error={textError || undefined}
              onChange={(event) => {
                setText(event.target.value);
                if (textError) setTextError("");
              }}
            />
            <p className="mt-1 text-right text-caption tabular-nums text-text-secondary" aria-hidden="true">
              {text.length}/{ERROR_REPORT_MAX}
            </p>
          </div>

          {/* 사람에게는 보이지 않는 칸: 봇만 채운다. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              웹사이트
              <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>

          <p className="flex items-center gap-2 rounded-control bg-bg-surface px-3 py-2.5 text-caption text-text-secondary">
            <Info aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0" />
            운영자가 확인 후 가이드에 반영해요. 이메일 같은 개인정보는 적지 마세요.
          </p>

          <div aria-live="polite">
            {formError ? <p className="text-caption text-pen-red">{formError}</p> : null}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" onClick={handleClose}>
              취소
            </Button>
            <Button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "보내는 중" : "제보 보내기"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
