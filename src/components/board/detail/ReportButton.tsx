"use client";

import { useId, useState, type FormEvent } from "react";
import { reportAction } from "@/app/board/actions";
import {
  REPORT_DETAIL_MAX,
  REPORT_REASONS,
  REPORT_REASON_LABELS,
  type ReportReason,
} from "@/lib/board/action-schemas";
import { LoginLink } from "./LoginLink";
import { GENERIC_FAILURE } from "./notice";

interface ReportButtonProps {
  targetType: "post" | "comment";
  targetId: number;
  loggedIn: boolean;
}

type Phase = "closed" | "open" | "sending" | "done";

const TRIGGER = "text-[0.75rem] text-text-tertiary underline underline-offset-4 hover:text-text-secondary";

/** 글·댓글 신고. 사유를 고르고 '신고하기'를 눌러야 접수된다(확인 단계). 비로그인이면 로그인 안내만 보인다. */
export function ReportButton({ targetType, targetId, loggedIn }: ReportButtonProps) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [reason, setReason] = useState<ReportReason | "">("");
  const [detail, setDetail] = useState("");
  const [message, setMessage] = useState("");
  const groupName = useId();
  const detailId = useId();
  const subject = targetType === "post" ? "글" : "댓글";

  if (phase === "done") {
    return (
      <p role="status" className="text-[0.75rem] text-text-secondary">
        신고가 접수됐어요. 확인한 뒤 조치할게요.
      </p>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (phase === "sending") return;
    if (!reason) {
      setMessage("신고 사유를 골라 주세요.");
      return;
    }
    setPhase("sending");
    setMessage("");
    try {
      const result = await reportAction({ targetType, targetId, reason, detail: detail.trim() || undefined });
      if (result.ok) {
        setPhase("done");
        return;
      }
      setMessage(result.message);
    } catch {
      setMessage(GENERIC_FAILURE);
    }
    setPhase("open");
  }

  return (
    // display: contents — 신고 버튼은 부모 줄(flex-wrap)에 그대로 놓이고, 펼친 패널만 다음 줄을 차지한다.
    <div className="contents">
      <button
        type="button"
        aria-expanded={phase !== "closed"}
        onClick={() => setPhase(phase === "closed" ? "open" : "closed")}
        className={TRIGGER}
      >
        {subject} 신고
      </button>
      {phase === "closed" ? null : !loggedIn ? (
        <p role="status" className="basis-full text-[0.8125rem] text-text-secondary">
          로그인하면 신고할 수 있어요. <LoginLink />
        </p>
      ) : (
        <form
          onSubmit={submit}
          aria-label={`${subject} 신고`}
          className="flex w-full max-w-[420px] basis-full flex-col gap-3 rounded-card border border-border-default bg-bg-card p-4 text-left"
        >
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-[0.8125rem] font-bold text-text-primary">신고 사유</legend>
            {REPORT_REASONS.map((value) => (
              <label key={value} className="flex min-h-11 items-center gap-2 text-[0.8125rem] text-text-primary">
                <input
                  type="radio"
                  name={groupName}
                  value={value}
                  checked={reason === value}
                  onChange={() => setReason(value)}
                />
                {REPORT_REASON_LABELS[value]}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-1">
            <label htmlFor={detailId} className="text-[0.8125rem] font-bold text-text-primary">
              자세한 내용 <span className="font-normal text-text-tertiary">(선택)</span>
            </label>
            <textarea
              id={detailId}
              rows={2}
              maxLength={REPORT_DETAIL_MAX}
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              className="w-full resize-y rounded-control border border-border-input px-3 py-2 text-[0.8125rem] text-text-primary"
            />
          </div>
          <p role="status" aria-live="polite" className="min-h-4 text-[0.75rem] text-error-strong">
            {message}
          </p>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={phase === "sending"}
              className="inline-flex min-h-11 items-center rounded-control bg-bg-inverse px-4 text-[0.8125rem] font-bold text-text-inverse hover:opacity-90 disabled:opacity-60"
            >
              {phase === "sending" ? "접수하는 중…" : "신고하기"}
            </button>
            <button
              type="button"
              onClick={() => setPhase("closed")}
              className="inline-flex min-h-11 items-center rounded-control border border-border-strong px-4 text-[0.8125rem] text-text-primary hover:bg-bg-surface"
            >
              취소
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
