"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { deriveCourseRevision, lessonHref, type CourseProgressInput } from "./course-progress";
import { lessonLabel } from "./lesson-label";

export interface CourseRevisionNoticeProps {
  /** 코스의 진도 입력. 이 컴포넌트는 courseId·courseSlug·total·lessons만 읽는다. */
  input: Pick<CourseProgressInput, "courseId" | "courseSlug" | "courseTitle" | "total" | "lessons">;
  className?: string;
}

/** 안내 띠에 나열할 새 강의 수의 상한(넘으면 "외 N개") */
const MAX_LISTED = 6;

/**
 * 개편 안내 띠. 개편 전에 수료 배지를 받은 사람이 새 기준(더 늘어난 강의 수)으로는 아직 덜 끝낸 코스에만 보인다.
 * 배지와 진도는 그대로 두고, 새로 생긴 강의만 이어서 듣도록 안내한다. 서버 렌더·하이드레이션 전에는 그리지 않는다.
 */
export function CourseRevisionNotice({ input, className }: CourseRevisionNoticeProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const revision = useMemo(() => deriveCourseRevision(state, { ...input, orders: [] }), [state, input]);
  if (!hydrated || !revision) return null;

  const listed = revision.remaining.slice(0, MAX_LISTED);
  const rest = revision.remaining.length - listed.length;
  return (
    <aside
      role="note"
      aria-label={`${input.courseTitle} 개편 안내`}
      className={`rounded-card bg-warning-weak px-5 py-4 text-body-sm leading-[1.6] text-text-primary ${className ?? ""}`}
    >
      <p className="m-0 text-body font-bold text-warning-strong">코스가 새로 개편됐어요</p>
      <p className="m-0 mt-1">
        받은 수료 배지와 들은 기록은 그대로 두었어요. 새 기준으로는 {revision.total}강 중 {revision.done}강을
        마친 상태예요.
        {revision.remaining.length > 0
          ? " 새로 생기거나 바뀐 강의만 이어서 들으면 돼요."
          : " 새 강의는 준비되는 대로 열릴 거예요."}
      </p>
      {listed.length > 0 ? (
        <ul className="m-0 mt-2 flex list-none flex-col gap-0.5 p-0">
          {listed.map((lesson) => (
            <li key={lesson.id}>
              <Link
                href={lessonHref(input.courseSlug, lesson)}
                className="link inline-flex min-h-11 items-center"
              >
                {lessonLabel(lesson)} · {lesson.title}
              </Link>
            </li>
          ))}
          {rest > 0 ? <li className="text-text-secondary">외 {rest}개</li> : null}
        </ul>
      ) : null}
    </aside>
  );
}
