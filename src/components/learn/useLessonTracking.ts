"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";
import { progressStore, useProgress, type TabId } from "@/lib/progress";

export interface TrackedLesson {
  id: string;
  slug: string;
  title: string;
  order: number;
}

export interface LessonTrackingResult {
  tabsSeen: readonly TabId[];
  quizPassed: boolean;
}

/**
 * 탭이 활성화될 때마다 본 탭과 마지막 위치를 저장한다(첫 로드의 개념 탭 포함).
 * 서버 렌더에서는 빈 진도라서 아무것도 표시하지 않는다.
 */
export function useLessonTracking(
  courseId: string,
  lesson: TrackedLesson,
  /** null이면 아직 기록하지 않는다 */
  active: TabId | null,
): LessonTrackingResult {
  const state = useProgress();
  const { id, slug, title, order } = lesson;

  // 강의를 연 첫 순간 한 번만 보낸다(탭을 옮겨도, 같은 화면을 다시 그려도 다시 보내지 않는다).
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (active === null || started.current === id) return;
    started.current = id;
    track("lesson_start", { lesson_id: id, course_id: courseId });
  }, [active, id, courseId]);

  useEffect(() => {
    if (active === null) return;
    progressStore.markTabSeen(courseId, { id, slug, title, order }, active);
  }, [courseId, id, slug, title, order, active]);

  const entry = state.lessons[id];
  return { tabsSeen: entry?.tabsSeen ?? [], quizPassed: Boolean(entry?.quizPassedAt) };
}
