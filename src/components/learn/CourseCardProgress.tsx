"use client";

import clsx from "clsx";
import type { CourseMeta } from "@/lib/content/schema";
import { deriveCourseView, type LessonRef, type StepState } from "./course-progress";
import { useProgress } from "@/lib/progress/hooks";
import { useMemo } from "react";

export interface CourseCardProgressProps {
  course: Pick<CourseMeta, "slug" | "outline" | "status">;
  /** 공개된 강의(진도를 읽을 수 있는 강의). 없으면 점만 보여 준다. */
  lessons?: readonly LessonRef[];
}

const DOT: Record<StepState, string> = {
  done: "border-accent bg-accent",
  current: "border-2 border-accent bg-bg-card ring-2 ring-accent-weak",
  hint: "border-border-strong bg-bg-card",
  todo: "border-border-strong bg-bg-card",
  soon: "border-border-strong bg-bg-card",
};

export function CourseCardProgress({ course, lessons = [] }: CourseCardProgressProps) {
  const state = useProgress();
  const total = course.outline.length;
  const input = useMemo(
    () => ({
      courseId: course.slug,
      courseSlug: course.slug,
      courseTitle: "",
      total,
      orders: course.outline.map((o) => o.order),
      lessons,
    }),
    [course.slug, course.outline, lessons, total],
  );
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const showLine = course.status === "open" && view.hasProgress;
  const nextOrder = view.resume?.lesson.order;

  return (
    <div>
      <ol aria-label={`${total}강 로드맵`} className="mt-3 flex items-center gap-1.5">
        {course.outline.map((item) => {
          const raw = view.steps[item.order] ?? "todo";
          const dot: StepState = raw === "current" && !view.hasProgress ? "todo" : raw;
          return (
            <li
              key={item.order}
              data-lesson={item.order}
              data-state={dot}
              className={clsx("size-2.5 rounded-full border", DOT[dot])}
            >
              <span className="sr-only">
                {item.order}강{dot === "done" ? " 완료" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="mt-2 min-h-5 text-caption font-semibold text-accent">
        {showLine
          ? view.complete
            ? `${view.done} / ${total}강 완료 · 수료했어요`
            : `${view.done} / ${total}강 완료${nextOrder ? ` · 다음은 ${nextOrder}강` : ""}`
          : null}
      </p>
    </div>
  );
}
