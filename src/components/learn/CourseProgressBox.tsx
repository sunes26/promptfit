"use client";

import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import clsx from "clsx";
import { lessonHref, TAB_LABEL, type CourseProgressInput } from "./course-progress";
import { useCourseProgress } from "./useCourseProgress";

export interface CourseProgressBoxProps {
  input: CourseProgressInput;
}

/** 코스 상세 위쪽 "내 진행 상황". 손님·진행 중 모두 같은 높이. */
export function CourseProgressBox({ input }: CourseProgressBoxProps) {
  const view = useCourseProgress(input);
  const first = input.lessons[0];
  const resume = view.resume;

  let href: string | undefined;
  let label = "1강 시작하기";
  if (view.complete) {
    href = `/courses/${input.courseSlug}/complete`;
    label = "수료 확인하기";
  } else if (view.hasProgress && resume) {
    href = lessonHref(input.courseSlug, resume.lesson, resume.tab);
    label = `${resume.lesson.order}강 이어서 듣기`;
  } else if (first) {
    href = lessonHref(input.courseSlug, first);
  }

  return (
    <aside aria-label="내 진행 상황" className="rounded-card border border-border-default bg-bg-card p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-body-sm font-semibold text-text-primary">내 진행 상황</h2>
        <p
          className={clsx(
            "text-body-sm font-semibold",
            view.hasProgress ? "text-accent" : "text-text-primary",
          )}
        >
          {view.done} / {view.total}강
        </p>
      </div>
      <ProgressBar
        value={view.done}
        max={view.total}
        label={`${input.courseTitle} 진행률`}
        className="mt-3"
      />
      <p className="mt-2 min-h-5 text-caption text-text-secondary">
        {view.hasProgress && resume?.tab && !view.complete
          ? `${resume.lesson.order}강 「${TAB_LABEL[resume.tab]}」 탭에서 멈췄어요.`
          : "이 브라우저에 진도가 저장돼요"}
      </p>
      {href ? (
        <Button href={href} size="lg" className="mt-4 w-full">
          {label}
        </Button>
      ) : null}
    </aside>
  );
}
