"use client";

import { Check, ChevronRight, Info } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import type { CourseMeta } from "@/lib/content/schema";
import { lessonHref, type CourseProgressInput, type StepState } from "./course-progress";
import { lessonLabel } from "./lesson-label";
import { useCourseProgress } from "./useCourseProgress";

export interface RoadmapStatusProps {
  course: Pick<CourseMeta, "title" | "outline">;
  input: CourseProgressInput;
}

const HINT = "앞 강의를 먼저 하면 좋아요";

type Outline = CourseMeta["outline"][number];

function Mark({ text, step }: { text: string | number; step: StepState }) {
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
      {step === "done" ? <Check strokeWidth={2.5} className="size-4" /> : text}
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
      <Mark text={item.code ?? item.order} step={step} />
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
            <Info aria-hidden="true" strokeWidth={1.75} className="size-3.5" />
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
 * 앞 강 안내는 권장일 뿐 잠금이 아니다. 공개된 강의는 모두 눌러 읽을 수 있다.
 */
export function RoadmapStatus({ course, input }: RoadmapStatusProps) {
  const view = useCourseProgress(input);
  const core = course.outline.filter((o) => o.track !== "optional");
  const optional = course.outline.filter((o) => o.track === "optional");

  function renderItem(item: Outline) {
    const lesson = input.lessons.find((l) => l.order === item.order);
    const step: StepState = lesson ? (view.steps[item.order] ?? "todo") : "soon";
    const current = step === "current";
    const tab = current && view.resume?.lesson.id === lesson?.id ? view.resume?.tab : undefined;
    const row = clsx(
      "flex min-h-[74px] items-center gap-4 rounded-[16px] px-4 py-4 md:gap-[18px] md:px-[22px] md:py-5",
      current ? "border-2 border-accent bg-accent-weak" : "border border-border-default bg-bg-card",
    );
    const label = lessonLabel({ order: item.order, code: item.code, track: item.track });
    return (
      <li key={item.order} aria-current={current ? "step" : undefined}>
        {lesson ? (
          <Link
            href={lessonHref(input.courseSlug, lesson, tab)}
            aria-label={`${label} ${actionLabel(step, view.hasProgress)}: ${item.title}`}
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
  }

  return (
    <>
      <ol aria-label={`${course.title} 로드맵`} className="flex flex-col gap-3 pt-5">
        {core.map(renderItem)}
      </ol>
      {optional.length > 0 ? (
        <section aria-labelledby="optional-modules-title" className="mt-8">
          <h3 id="optional-modules-title" className="text-h4 font-bold text-text-primary">
            선택 모듈
          </h3>
          <p className="mt-1 text-body-sm text-text-secondary">
            원할 때 골라 듣는 강의예요. 수료에는 들어가지 않아요.
            {view.optionalTotal > 0 ? ` (${view.optionalDone}/${view.optionalTotal} 완료)` : ""}
          </p>
          <ol aria-label={`${course.title} 선택 모듈`} className="flex flex-col gap-3 pt-4">
            {optional.map(renderItem)}
          </ol>
        </section>
      ) : null}
    </>
  );
}
