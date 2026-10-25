"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { progressStore } from "@/lib/progress";

export function ResetProgress() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  function confirm() {
    progressStore.reset();
    setOpen(false);
    setDone(true);
  }

  return (
    <div>
      <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-body-sm text-text-secondary">
          이 브라우저에 저장된 진도, 배지, 북마크를 모두 지워요. 되돌릴 수 없어요.
        </p>
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setOpen(true);
          }}
          className="inline-flex min-h-11 shrink-0 items-center rounded-control border border-pen-red bg-bg-card px-4 text-body-sm font-semibold text-pen-red hover:bg-pen-red-weak"
        >
          기록 지우기
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-6 text-caption text-text-secondary">
        {done ? "학습 기록을 모두 지웠어요." : ""}
      </p>
      <Modal open={open} onClose={() => setOpen(false)} title="학습 기록을 지울까요?">
        <p className="text-body-sm text-text-secondary">
          진도, 퀴즈 기록, 배지, 북마크가 이 브라우저에서 사라져요. 지운 기록은 다시 가져올 수 없어요.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-control border border-border-strong bg-bg-card px-4 text-body-sm font-semibold text-text-primary hover:bg-bg-surface"
          >
            취소
          </button>
          <button
            type="button"
            onClick={confirm}
            className="inline-flex min-h-11 items-center justify-center rounded-control bg-pen-red px-4 text-body-sm font-semibold text-text-inverse"
          >
            지우기
          </button>
        </div>
      </Modal>
    </div>
  );
}
