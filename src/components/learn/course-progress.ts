import { effectiveStatus } from "@/lib/progress/selectors";
import type { LessonRef, ProgressState, TabId } from "@/lib/progress/types";

export type { LessonRef };

/** 서버에서 클라이언트로 넘기는 코스 정보(직렬화 가능한 값만). */
export interface CourseProgressInput {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  /** 수료 기준 강의 수(코어 강의만, 공개 전 강의 포함). 선택 트랙은 들어가지 않는다. */
  total: number;
  /** 로드맵의 코어 강의 순서 */
  orders: readonly number[];
  /** 로드맵의 선택 트랙 강의 순서(없으면 선택 트랙이 없는 코스) */
  optionalOrders?: readonly number[];
  /** 공개된 강의(코어와 선택 모두), 순서대로. 선택 강의는 track이 "optional"이다. */
  lessons: readonly LessonRef[];
}

export type StepState = "done" | "current" | "hint" | "todo" | "soon";

export interface ResumeTarget {
  lesson: LessonRef;
  tab?: TabId;
}

export interface CourseView {
  /** 끝낸 코어 강의 수 */
  done: number;
  /** 수료 기준 강의 수 */
  total: number;
  complete: boolean;
  hasProgress: boolean;
  resume?: ResumeTarget;
  steps: Readonly<Record<number, StepState>>;
  /** 끝낸 선택 트랙 강의 수(수료에는 들어가지 않는다) */
  optionalDone: number;
  /** 공개된 선택 트랙 강의 수 */
  optionalTotal: number;
}

export const TAB_LABEL: Readonly<Record<TabId, string>> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
  today: "오늘 할 일",
  check: "확인 3분",
};

export function lessonHref(courseSlug: string, lesson: LessonRef, tab?: TabId): string {
  return `/courses/${courseSlug}/${lesson.slug}${tab ? `#${tab}` : ""}`;
}

export const isOptionalLesson = (l: Pick<LessonRef, "track">): boolean => l.track === "optional";

function buildSteps(
  input: CourseProgressInput,
  state: ProgressState,
  currentOrder?: number,
): Record<number, StepState> {
  const published = new Set(input.lessons.map((l) => l.order));
  const entries = input.orders.map((order): [number, StepState] => {
    const lesson = input.lessons.find((l) => l.order === order);
    if (!lesson) return [order, "soon"];
    if (effectiveStatus(state, lesson) === "done") return [order, "done"];
    if (order === currentOrder) return [order, "current"];
    const prev = input.orders[input.orders.indexOf(order) - 1];
    if (currentOrder !== undefined && prev === currentOrder && published.has(order)) return [order, "hint"];
    return [order, "todo"];
  });
  // 선택 트랙은 순서 없이 언제든 들을 수 있어 "현재"·"힌트" 없이 완료/시작 전/곧 공개만 가진다.
  const optional = (input.optionalOrders ?? []).map((order): [number, StepState] => {
    const lesson = input.lessons.find((l) => l.order === order);
    if (!lesson) return [order, "soon"];
    return [order, effectiveStatus(state, lesson) === "done" ? "done" : "todo"];
  });
  return Object.fromEntries([...entries, ...optional]);
}

export function deriveCourseView(state: ProgressState, input: CourseProgressInput): CourseView {
  const core = input.lessons.filter((l) => !isOptionalLesson(l));
  const optional = input.lessons.filter(isOptionalLesson);
  const done = core.filter((l) => effectiveStatus(state, l) === "done").length;
  const optionalDone = optional.filter((l) => effectiveStatus(state, l) === "done").length;
  const complete = input.total > 0 && done >= input.total;
  const next = core.find((l) => effectiveStatus(state, l) !== "done");
  const last = state.lastPosition[input.courseId];
  const lastLesson = last ? input.lessons.find((l) => l.id === last.lessonId) : undefined;
  const resume: ResumeTarget | undefined =
    lastLesson && effectiveStatus(state, lastLesson) !== "done"
      ? { lesson: lastLesson, tab: last?.tab }
      : next
        ? { lesson: next }
        : undefined;
  const started = input.lessons.some((l) => effectiveStatus(state, l) !== "todo");
  return {
    done,
    total: input.total,
    complete,
    hasProgress: done > 0 || optionalDone > 0 || started || Boolean(last),
    resume,
    steps: buildSteps(input, state, next?.order),
    optionalDone,
    optionalTotal: optional.length,
  };
}

export interface CourseRevision {
  /** 아직 끝내지 않은 코어 강의, 순서대로 */
  remaining: readonly LessonRef[];
  done: number;
  total: number;
}

/**
 * 개편 안내 대상: 이미 수료 배지를 받았는데(배지는 유지) 새 기준으로는 아직 덜 끝낸 코스.
 * 배지·진도는 건드리지 않고 남은 강의만 알려 준다. 해당 없으면 null.
 */
export function deriveCourseRevision(state: ProgressState, input: CourseProgressInput): CourseRevision | null {
  if (!state.badges[input.courseId]) return null;
  const view = deriveCourseView(state, input);
  if (view.complete) return null;
  const remaining = input.lessons.filter((l) => !isOptionalLesson(l) && effectiveStatus(state, l) !== "done");
  return { remaining, done: view.done, total: view.total };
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
