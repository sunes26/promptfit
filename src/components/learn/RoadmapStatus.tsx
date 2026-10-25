"use client";

import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import type { CourseMeta } from "@/lib/content/schema";
import { lessonHref, type CourseProgressInput, type StepState } from "./course-progress";
import { RoadmapStep, type RoadmapStepStatus } from "./RoadmapStep";
import { useCourseProgress } from "./useCourseProgress";

export interface RoadmapStatusProps {
  course: Pick<CourseMeta, "title" | "outline">;
  input: CourseProgressInput;
}

const STEP_STATUS: Record<StepState, RoadmapStepStatus> = {
  done: "done",
  current: "current",
  hint: "todo",
  todo: "todo",
  soon: "todo",
};

const HINT = "이전 강의를 먼저 완료하세요";

/**
 * 로드맵 한 줄마다 진도 표시를 덧입힌다. 잠금은 눈에 보이는 안내일 뿐
 * 모든 링크는 그대로 눌러 읽을 수 있다. 손님과 진도가 있는 사람의 줄 높이는 같다.
 */
export function RoadmapStatus({ course, input }: RoadmapStatusProps) {
  const view = useCourseProgress(input);
  const last = course.outline.length - 1;

  return (
    <ol aria-label={`${course.title} 로드맵`} className="mt-8">
      {course.outline.map((item, index) => {
        const lesson = input.lessons.find((l) => l.order === item.order);
        const step = view.steps[item.order] ?? "todo";
        const isCurrent = step === "current";
        const tab = isCurrent && view.resume?.lesson.id === lesson?.id ? view.resume?.tab : undefined;
        const href = lesson ? lessonHref(input.courseSlug, lesson, tab) : undefined;
        const label = isCurrent
          ? view.hasProgress
            ? "이어서 듣기"
            : "시작하기"
          : step === "done"
            ? "다시 보기"
            : `${item.order}강 보기`;
        const action = href ? (
          <div className="flex flex-col items-start gap-1 md:items-end">
            <Link
              href={href}
              className={buttonClasses(isCurrent ? "primary" : "secondary", "md", false)}
              aria-label={`${item.order}강 ${label}`}
            >
              {label}
            </Link>
            <span className="inline-flex min-h-5 items-center gap-1 text-caption text-text-tertiary">
              {step === "done" ? (
                <span className="inline-flex items-center gap-1 font-semibold text-success">
                  <Check aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                  완료
                </span>
              ) : null}
              {step === "hint" ? (
                <>
                  <Lock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
                  {HINT}
                </>
              ) : null}
            </span>
          </div>
        ) : undefined;
        return (
          <RoadmapStep
            key={item.order}
            order={item.order}
            title={item.title}
            goal={item.goal}
            meta={`${item.minutes}분 · 퀴즈 ${item.quizCount}문항`}
            status={STEP_STATUS[step]}
            isLast={index === last}
            lockedLabel="곧 공개"
            action={action}
          />
        );
      })}
    </ol>
  );
}
