"use client";

import { useMemo } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { CourseMeta } from "@/lib/content/schema";
import { useProgress } from "@/lib/progress/hooks";
import { deriveCourseView, type LessonRef } from "./course-progress";

export interface CourseCardProgressProps {
  course: Pick<CourseMeta, "slug" | "title" | "outline" | "status">;
  /** 공개된 강의(진도를 읽을 수 있는 강의). 없으면 0%로 보여 준다. */
  lessons?: readonly LessonRef[];
}

const EMPTY: readonly LessonRef[] = [];

/** 코스 카드 아래 진행 막대와 "40% 진행했어요" 줄(시안 31:63). 서버와 첫 렌더는 "시작 전". */
export function CourseCardProgress({ course, lessons = EMPTY }: CourseCardProgressProps) {
  const state = useProgress();
  const total = course.outline.length;
  const input = useMemo(
    () => ({
      courseId: course.slug,
      courseSlug: course.slug,
      courseTitle: course.title,
      total,
      orders: course.outline.map((o) => o.order),
      lessons,
    }),
    [course.slug, course.title, course.outline, lessons, total],
  );
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const percent = total > 0 ? Math.round((view.done / total) * 100) : 0;
  const caption = view.complete ? "수료했어요" : view.done > 0 ? `${percent}% 진행했어요` : "시작 전";

  return (
    <div className="flex flex-col gap-2 pt-2">
      <ProgressBar value={view.done} max={total} label={`${course.title} 진행률`} />
      <p aria-live="polite" className="text-caption text-text-secondary">
        {caption}
      </p>
    </div>
  );
}
