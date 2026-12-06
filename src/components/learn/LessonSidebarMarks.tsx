"use client";

import { Check } from "lucide-react";
import clsx from "clsx";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useProgress } from "@/lib/progress/hooks";
import { lessonStatus } from "@/lib/progress/selectors";

function useDone(lessonId?: string): boolean {
  const state = useProgress();
  return lessonId ? lessonStatus(state, lessonId) === "done" : false;
}

/** 강의 목록 앞 표시(시안 31:279): 완료는 ✓, 아니면 순서 숫자. */
export function LessonMark({ lessonId, order, current }: { lessonId?: string; order: number; current: boolean }) {
  const done = useDone(lessonId);
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "inline-flex w-4 shrink-0 justify-center pt-0.5 text-label font-bold",
        current ? "text-accent-strong" : "text-text-tertiary",
      )}
    >
      {done ? <Check strokeWidth={2.5} className="size-3.5" /> : order}
    </span>
  );
}

export function DoneText({ lessonId }: { lessonId?: string }) {
  return useDone(lessonId) ? <span className="sr-only">완료, </span> : null;
}

export interface StripProgressProps {
  lessonIds: readonly string[];
  total: number;
  label: string;
  /** true면 화면 읽기 프로그램에서 숨긴 막대(접는 목차 버튼 안에서 쓴다) */
  decorative?: boolean;
  className?: string;
}

/** 강의 화면 위 띠의 코스 진행 막대와 "2 / 10"(시안 31:270). */
export function StripProgress({ lessonIds, total, label, decorative = false, className }: StripProgressProps) {
  const state = useProgress();
  const done = lessonIds.filter((id) => lessonStatus(state, id) === "done").length;
  const percent = total > 0 ? (Math.min(done, total) / total) * 100 : 0;
  return (
    <span className={clsx("flex min-w-0 items-center gap-3", className)}>
      {decorative ? (
        <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-bg-surface-2">
          <span className="block h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
        </span>
      ) : (
        <span className="w-60 shrink-0">
          <ProgressBar value={done} max={total} label={label} />
        </span>
      )}
      <span className="shrink-0 text-label text-text-secondary">
        {done} / {total}
      </span>
    </span>
  );
}
