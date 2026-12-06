"use client";

import { Check, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import type { CourseMeta } from "@/lib/content/schema";
import { lessonHref, type CourseProgressInput, type StepState } from "./course-progress";
import { useCourseProgress } from "./useCourseProgress";

export interface RoadmapStatusProps {
  course: Pick<CourseMeta, "title" | "outline">;
  input: CourseProgressInput;
}

const HINT = "이전 강의를 먼저 완료하세요";

type Outline = CourseMeta["outline"][number];

function Mark({ order, step }: { order: number; step: StepState }) {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "grid size-[34px] shrink-0 place-items-center rounded-full text-body-sm font-bold leading-none",
        step === "done" && "bg-teal text-text-inverse",
        step === "current" && "bg-accent text-text-inverse",
        step !== "done" && step !== "current" && "bg-bg-surface text-text-secondary",
      )}
    >
      {step === "done" ? <Check strokeWidth={2.5} className="size-4" /> : order}
    </span>
  );
}

function statusText(step: StepState, hasProgress: boolean): string {
  if (step === "done") return "완료";
  if (step === "current") return hasProgress ? "진행 중" : "시작 전";
  if (step === "soon") return "곧 공개";
  return "시작 전";
}

function actionLabel(step: StepState, hasProgress: boolean): string {
  if (step === "done") return "다시 보기";
  if (step === "current") return hasProgress ? "이어서 듣기" : "시작하기";
  return "보기";
}

interface RowBodyProps {
  item: Outline;
  step: StepState;
  hasProgress: boolean;
}

function RowBody({ item, step, hasProgress }: RowBodyProps) {
  const current = step === "current";
  return (
    <>
      <Mark order={item.order} step={step} />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className={clsx("text-body-lg font-bold leading-snug", step === "soon" ? "text-text-tertiary" : "text-text-primary")}>
          {item.title}
        </span>
        <span className={clsx("text-label", current ? "font-bold text-accent-strong" : "text-text-tertiary")}>
          <span>{statusText(step, hasProgress)}</span>
          {` · ${item.minutes}분 · 퀴즈 ${item.quizCount}문항`}
        </span>
        {step === "hint" ? (
          <span className="inline-flex items-center gap-1 text-label text-text-tertiary">
            <Lock aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
            {HINT}
          </span>
        ) : null}
      </span>
      {step === "soon" ? null : (
        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-disabled" />
      )}
    </>
  );
}

/**
 * 코스 상세의 강의 목록(시안 31:176). 줄 전체가 강의 링크이고, 진도에 따라 완료·진행 중 표시가 붙는다.
 * 잠금은 눈에 보이는 안내일 뿐 공개된 강의는 모두 눌러 읽을 수 있다.
 */
export function RoadmapStatus({ course, input }: RoadmapStatusProps) {
  const view = useCourseProgress(input);

  return (
    <ol aria-label={`${course.title} 로드맵`} className="flex flex-col gap-3 pt-5">
      {course.outline.map((item) => {
        const lesson = input.lessons.find((l) => l.order === item.order);
        const step: StepState = lesson ? (view.steps[item.order] ?? "todo") : "soon";
        const current = step === "current";
        const tab = current && view.resume?.lesson.id === lesson?.id ? view.resume?.tab : undefined;
        const row = clsx(
          "flex min-h-[74px] items-center gap-4 rounded-[16px] px-4 py-4 md:gap-[18px] md:px-[22px] md:py-5",
          current ? "border-2 border-accent bg-accent-weak" : "border border-border-default bg-bg-card",
        );
        return (
          <li key={item.order} aria-current={current ? "step" : undefined}>
            {lesson ? (
              <Link
                href={lessonHref(input.courseSlug, lesson, tab)}
                aria-label={`${item.order}강 ${actionLabel(step, view.hasProgress)}: ${item.title}`}
                className={row}
              >
                <RowBody item={item} step={step} hasProgress={view.hasProgress} />
              </Link>
            ) : (
              <div className={row}>
                <RowBody item={item} step={step} hasProgress={view.hasProgress} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
