"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { track } from "@/lib/analytics";
import { progressStore, useProgress } from "@/lib/progress";
import { useLessonContext } from "./LessonContext";

export interface SavePointProps {
  /** 프런트매터 savePoints[].id 와 같아야 한다 */
  id: string;
}

/** "여기까지 하면 오늘은 쉬어도 돼요" 표시. 누르면 이 기기의 진도에 저장된다(다시 누르면 취소). */
export function SavePoint({ id }: SavePointProps) {
  const ctx = useLessonContext();
  const state = useProgress();
  const label = ctx?.savePoints.find((p) => p.id === id)?.label ?? "여기까지";
  const reached = ctx ? (state.lessons[ctx.lesson.id]?.savePoints ?? []).includes(id) : false;

  function toggle() {
    if (!ctx) return;
    const next = !reached;
    progressStore.markSavePoint(ctx.courseId, ctx.lesson.id, id, next);
    if (next) track("savepoint_reach", { lesson_id: ctx.lesson.id, savepoint_id: id });
  }

  const Icon = reached ? BookmarkCheck : Bookmark;
  return (
    <div
      data-save-point={id}
      className="my-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-dashed border-border-strong bg-bg-surface px-5 py-4"
    >
      <p className="m-0 flex items-center gap-2 text-body-sm font-bold text-text-primary">
        <Icon aria-hidden="true" size={20} className="text-teal-strong" />
        <span>
          저장 지점 · {label}
          <span className="block text-caption font-medium text-text-secondary">
            여기까지 했다면 오늘은 쉬어도 돼요. 다음에 이어서 하면 돼요.
          </span>
        </span>
      </p>
      <button
        type="button"
        aria-pressed={reached}
        disabled={!ctx}
        onClick={toggle}
        className="min-h-11 rounded-control border border-border-strong bg-bg-card px-4 text-body-sm font-bold text-text-primary hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-weak aria-pressed:text-accent-strong"
      >
        {reached ? "여기까지 했어요 (취소)" : "여기까지 했어요"}
      </button>
    </div>
  );
}
