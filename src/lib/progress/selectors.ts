import type { LessonProgress, ProgressState } from "./types";

export type LessonStatus = "done" | "started" | "todo";

/** 진도를 읽을 때 필요한 강의 정보. legacyIds가 있으면 옛 강의 기록도 함께 본다. */
export interface LessonKey {
  id: string;
  legacyIds?: readonly string[];
}

export function lessonStatus(s: ProgressState, lessonId: string): LessonStatus {
  const lesson = s.lessons[lessonId];
  if (!lesson) return "todo";
  if (lesson.completedAt) return "done";
  return lesson.tabsSeen.length > 0 || lesson.lastQuiz ? "started" : "todo";
}

/**
 * 개편으로 id가 바뀐 강의를 위한 읽기 전용 해석(저장값은 고쳐 쓰지 않는다).
 * 자기 id 또는 legacyIds 중 하나라도 끝냈으면 done, 하나라도 시작했으면 started.
 * 옛 id가 합쳐져 사라진 강의(mergedInto)여도 같은 방식으로 새 강의에 반영된다.
 */
export function effectiveStatus(s: ProgressState, lesson: LessonKey): LessonStatus {
  const own = lessonStatus(s, lesson.id);
  const legacy = (lesson.legacyIds ?? []).map((id) => lessonStatus(s, id));
  if (own === "done" || legacy.includes("done")) return "done";
  if (own === "started" || legacy.includes("started")) return "started";
  return "todo";
}

/**
 * 완료 기록이 있는 쪽을 우선해 돌려준다(완료일·퀴즈 점수 표시용).
 * 자기 기록이 완료면 그것, 아니면 완료한 옛 강의 기록, 없으면 자기 기록.
 */
export function effectiveRecord(s: ProgressState, lesson: LessonKey): LessonProgress | undefined {
  const own = s.lessons[lesson.id];
  if (own?.completedAt) return own;
  const done = (lesson.legacyIds ?? []).map((id) => s.lessons[id]).find((l) => Boolean(l?.completedAt));
  return done ?? own;
}

/** 강의 id 문자열 또는 legacyIds를 가진 강의 정보 */
export type LessonKeyInput = string | LessonKey;

const toKey = (l: LessonKeyInput): LessonKey => (typeof l === "string" ? { id: l } : l);

/**
 * lessons는 강의 순서대로 전달한다(수료 대상인 코어 강의만). nextLessonId는 순서상 처음으로 끝내지 않은 강의.
 */
export function courseProgress(
  s: ProgressState,
  _courseId: string,
  lessons: readonly LessonKeyInput[],
): { done: number; total: number; nextLessonId?: string; complete: boolean } {
  const keys = lessons.map(toKey);
  const total = keys.length;
  const done = keys.filter((k) => effectiveStatus(s, k) === "done").length;
  const nextLessonId = keys.find((k) => effectiveStatus(s, k) !== "done")?.id;
  return { done, total, nextLessonId, complete: total > 0 && done === total };
}
