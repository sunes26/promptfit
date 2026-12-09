"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import type { LessonRef } from "@/lib/progress/types";
import { lessonHref } from "./course-progress";
import { lessonLabel } from "./lesson-label";
import { missingPrerequisite } from "./prerequisite";

export interface PrerequisiteNoteProps {
  courseSlug: string;
  /** 코스의 공개된 코어 강의, 순서대로 */
  coreLessons: readonly LessonRef[];
  currentId: string;
}

/**
 * 앞 강을 아직 끝내지 않은 채 주소로 바로 들어온 사람에게 보이는 안내 띠. 강의를 막지 않고 앞 강 링크만 건다.
 * 서버 렌더·하이드레이션 전에는 진도를 몰라서 그리지 않는다(이미 끝낸 사람에게 깜빡이지 않게).
 */
export function PrerequisiteNote({ courseSlug, coreLessons, currentId }: PrerequisiteNoteProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  // 닫음은 저장하지 않는다(SafetyGateBanner와 같은 방식). 강의마다 내용이 달라 강 id로 구분한다.
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const prev = useMemo(
    () => missingPrerequisite(state, coreLessons, currentId),
    [state, coreLessons, currentId],
  );

  if (!hydrated || !prev || dismissedFor === currentId) return null;
  const label = lessonLabel({ order: prev.order, code: prev.code, track: prev.track });

  return (
    <aside
      role="note"
      aria-label="앞 강 안내"
      data-prerequisite-note
      className="flex flex-col gap-1 rounded-card bg-accent-weak px-5 py-4 text-body-sm leading-[1.6] text-text-primary shadow-popover sm:flex-row sm:items-center sm:justify-between sm:gap-4"
    >
      <p className="m-0 font-bold">앞 강을 먼저 하면 좋아요. 지금 이 강의도 그대로 볼 수 있어요.</p>
      <div className="flex shrink-0 items-center gap-1">
        <Link href={lessonHref(courseSlug, prev)} className="link inline-flex min-h-11 items-center">
          {`이전 강: ${label} ${prev.title}`}
        </Link>
        <button
          type="button"
          onClick={() => setDismissedFor(currentId)}
          aria-label="앞 강 안내 닫기"
          className="inline-flex min-h-11 items-center rounded-button px-3 text-text-secondary hover:bg-bg-surface"
        >
          닫기
        </button>
      </div>
    </aside>
  );
}
