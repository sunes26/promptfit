import type { ProgressState } from "./types";

export function lessonStatus(s: ProgressState, lessonId: string): "done" | "started" | "todo" {
  const lesson = s.lessons[lessonId];
  if (!lesson) return "todo";
  if (lesson.completedAt) return "done";
  return lesson.tabsSeen.length > 0 || lesson.lastQuiz ? "started" : "todo";
}

/** lessonIds는 강의 순서대로 전달한다. nextLessonId는 순서상 처음으로 끝내지 않은 강의. */
export function courseProgress(
  s: ProgressState,
  _courseId: string,
  lessonIds: string[],
): { done: number; total: number; nextLessonId?: string; complete: boolean } {
  const total = lessonIds.length;
  const done = lessonIds.filter((id) => lessonStatus(s, id) === "done").length;
  const nextLessonId = lessonIds.find((id) => lessonStatus(s, id) !== "done");
  return { done, total, nextLessonId, complete: total > 0 && done === total };
}
