import { lessonStatus } from "@/lib/progress/selectors";
import type { LessonRef, ProgressState, TabId } from "@/lib/progress/types";

export type { LessonRef };

/** 서버에서 클라이언트로 넘기는 코스 정보(직렬화 가능한 값만). */
export interface CourseProgressInput {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  /** 코스 전체 강의 수(공개 전 강의 포함) */
  total: number;
  /** 로드맵의 모든 강의 순서 */
  orders: readonly number[];
  /** 공개된 강의, 순서대로 */
  lessons: readonly LessonRef[];
}

export type StepState = "done" | "current" | "hint" | "todo" | "soon";

export interface ResumeTarget {
  lesson: LessonRef;
  tab?: TabId;
}

export interface CourseView {
  done: number;
  total: number;
  complete: boolean;
  hasProgress: boolean;
  resume?: ResumeTarget;
  steps: Readonly<Record<number, StepState>>;
}

export const TAB_LABEL: Readonly<Record<TabId, string>> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
};

export function lessonHref(courseSlug: string, lesson: LessonRef, tab?: TabId): string {
  return `/courses/${courseSlug}/${lesson.slug}${tab ? `#${tab}` : ""}`;
}

function buildSteps(
  input: CourseProgressInput,
  state: ProgressState,
  currentOrder?: number,
): Record<number, StepState> {
  const published = new Set(input.lessons.map((l) => l.order));
  const entries = input.orders.map((order): [number, StepState] => {
    const lesson = input.lessons.find((l) => l.order === order);
    if (!lesson) return [order, "soon"];
    if (lessonStatus(state, lesson.id) === "done") return [order, "done"];
    if (order === currentOrder) return [order, "current"];
    const prev = input.orders[input.orders.indexOf(order) - 1];
    if (currentOrder !== undefined && prev === currentOrder && published.has(order)) return [order, "hint"];
    return [order, "todo"];
  });
  return Object.fromEntries(entries);
}

export function deriveCourseView(state: ProgressState, input: CourseProgressInput): CourseView {
  const done = input.lessons.filter((l) => lessonStatus(state, l.id) === "done").length;
  const complete = input.total > 0 && done >= input.total;
  const next = input.lessons.find((l) => lessonStatus(state, l.id) !== "done");
  const last = state.lastPosition[input.courseId];
  const lastLesson = last ? input.lessons.find((l) => l.id === last.lessonId) : undefined;
  const resume: ResumeTarget | undefined =
    lastLesson && lessonStatus(state, lastLesson.id) !== "done"
      ? { lesson: lastLesson, tab: last?.tab }
      : next
        ? { lesson: next }
        : undefined;
  const started = input.lessons.some((l) => lessonStatus(state, l.id) !== "todo");
  return {
    done,
    total: input.total,
    complete,
    hasProgress: done > 0 || started || Boolean(last),
    resume,
    steps: buildSteps(input, state, next?.order),
  };
}

/** 통과한 퀴즈가 있는 강의 수 */
export function passedQuizCount(state: ProgressState): number {
  return Object.values(state.lessons).filter((l) => Boolean(l.quizPassedAt)).length;
}

/** "2026.11.30" */
export function formatDotDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}.${mm}.${dd}`;
}

/** "11.30" */
export function formatShortDate(iso: string): string {
  return formatDotDate(iso).slice(5);
}

/** 처음 공부한 날부터 마지막 날까지 "N일". 같은 날이면 "하루". */
export function spanText(fromIso: string | undefined, toIso: string | undefined): string {
  if (!fromIso || !toIso) return "-";
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return "-";
  const days = Math.floor(Math.max(to - from, 0) / 86_400_000) + 1;
  return days <= 1 ? "하루" : `${days}일`;
}
