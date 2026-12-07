"use client";

import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { lessonHref, TAB_LABEL, type CourseProgressInput, type CourseView } from "./course-progress";
import { lessonLabel } from "./lesson-label";
import { useCourseProgress } from "./useCourseProgress";

export interface CourseProgressBoxProps {
  input: CourseProgressInput;
}

function firstCoreLesson(input: CourseProgressInput) {
  return input.lessons.find((l) => l.track !== "optional") ?? input.lessons[0];
}

interface PrimaryAction {
  href: string;
  label: string;
}

function primaryAction(input: CourseProgressInput, view: CourseView): PrimaryAction | undefined {
  const first = firstCoreLesson(input);
  if (view.complete) return { href: `/courses/${input.courseSlug}/complete`, label: "수료 확인하기" };
  if (view.hasProgress && view.resume) {
    return {
      href: lessonHref(input.courseSlug, view.resume.lesson, view.resume.tab),
      label: `${lessonLabel(view.resume.lesson)} 이어서 듣기`,
    };
  }
  return first ? { href: lessonHref(input.courseSlug, first), label: `${lessonLabel(first)} 시작하기` } : undefined;
}

/** 코스 상세 히어로의 진행 막대와 행동 버튼(시안 31:163·31:167). 손님·진행 중 모두 같은 높이. */
export function CourseProgressBox({ input }: CourseProgressBoxProps) {
  const view = useCourseProgress(input);
  const first = firstCoreLesson(input);
  const primary = primaryAction(input, view);
  const showRestart = Boolean(first) && view.hasProgress && !view.complete;
  const resumeTab = view.hasProgress && !view.complete ? view.resume?.tab : undefined;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex w-full max-w-[420px] flex-col gap-2">
        <ProgressBar value={view.done} max={view.total} label={`${input.courseTitle} 진행률`} />
        <p className="min-h-5 text-caption text-text-secondary">
          <span>{`${view.done} / ${view.total}강 완료`}</span>
          {resumeTab && view.resume ? (
            <span>{` · ${lessonLabel(view.resume.lesson)} 「${TAB_LABEL[resumeTab]}」 탭에서 멈췄어요`}</span>
          ) : null}
        </p>
      </div>
      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        {primary ? (
          <Button href={primary.href} size="lg" className="w-full sm:w-auto">
            {primary.label}
          </Button>
        ) : null}
        {showRestart && first ? (
          <Button href={lessonHref(input.courseSlug, first)} variant="secondary" size="lg" className="w-full sm:w-auto">
            처음부터
          </Button>
        ) : null}
      </div>
    </div>
  );
}
