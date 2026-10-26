"use client";

import { Check } from "lucide-react";
import clsx from "clsx";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useProgress } from "@/lib/progress/hooks";
import { lessonStatus } from "@/lib/progress/selectors";

export function LessonMark({
  lessonId,
  order,
  current,
}: {
  lessonId?: string;
  order: number;
  current: boolean;
}) {
  const state = useProgress();
  const done = lessonId ? lessonStatus(state, lessonId) === "done" : false;
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-label font-semibold",
        done
          ? "bg-accent text-text-inverse"
          : current
            ? "border-2 border-accent bg-bg-card text-accent"
            : "bg-border-default text-text-secondary",
      )}
    >
      {done ? <Check strokeWidth={2.5} className="size-3.5" /> : order}
    </span>
  );
}

export function DoneText({ lessonId }: { lessonId?: string }) {
  const state = useProgress();
  const done = lessonId ? lessonStatus(state, lessonId) === "done" : false;
  return done ? <span className="sr-only">완료, </span> : null;
}

export function SidebarProgress({ lessonIds, total }: { lessonIds: readonly string[]; total: number }) {
  const state = useProgress();
  const done = lessonIds.filter((id) => lessonStatus(state, id) === "done").length;
  return (
    <div className="px-3 pb-3">
      <p className="text-caption text-text-secondary">
        {done}/{total} 완료
      </p>
      <ProgressBar value={done} max={total} label="코스 진행률" className="mt-1.5" />
    </div>
  );
}
