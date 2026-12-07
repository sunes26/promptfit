import type {
  BookmarkItem,
  CheckPatch,
  LessonProgress,
  LessonRef,
  ProgressState,
  QuizResult,
  TabId,
} from "./types";

export const MAX_BOOKMARKS = 200;

const now = (): string => new Date().toISOString();

function baseLesson(s: ProgressState, courseId: string, lessonId: string): LessonProgress {
  return s.lessons[lessonId] ?? { lessonId, courseId, tabsSeen: [] };
}

function withLesson(s: ProgressState, lesson: LessonProgress): ProgressState {
  return { ...s, lessons: { ...s.lessons, [lesson.lessonId]: lesson } };
}

export function reduceTabSeen(
  s: ProgressState,
  courseId: string,
  lesson: LessonRef,
  tab: TabId,
): ProgressState {
  const current = baseLesson(s, courseId, lesson.id);
  const pos = s.lastPosition[courseId];
  const seen = current.tabsSeen.includes(tab);
  if (seen && pos?.lessonId === lesson.id && pos.tab === tab) return s;
  const withTabs = seen ? s : withLesson(s, { ...current, tabsSeen: [...current.tabsSeen, tab] });
  return {
    ...withTabs,
    lastPosition: {
      ...withTabs.lastPosition,
      [courseId]: {
        lessonId: lesson.id,
        lessonSlug: lesson.slug,
        lessonTitle: lesson.title,
        order: lesson.order,
        tab,
        at: now(),
      },
    },
  };
}

export function reduceQuiz(
  s: ProgressState,
  courseId: string,
  lessonId: string,
  r: QuizResult,
): ProgressState {
  const current = baseLesson(s, courseId, lessonId);
  const at = now();
  const quizPassedAt = r.allCorrect ? (current.quizPassedAt ?? at) : current.quizPassedAt;
  return withLesson(s, {
    ...current,
    ...(quizPassedAt ? { quizPassedAt } : {}),
    lastQuiz: { answers: { ...r.answers }, correctIds: [...r.correctIds], at },
  });
}

/** 서술·수정형 문항에서 자가 점검으로 체크한 요소 수를 기록한다(점수·통과와 무관, 기록만). */
export function reduceSelfCheck(
  s: ProgressState,
  courseId: string,
  lessonId: string,
  questionId: string,
  checked: number,
): ProgressState {
  const count = Number.isFinite(checked) ? Math.max(0, Math.floor(checked)) : 0;
  const current = baseLesson(s, courseId, lessonId);
  if (current.selfChecks?.[questionId] === count) return s;
  return withLesson(s, { ...current, selfChecks: { ...current.selfChecks, [questionId]: count } });
}

/** 저장 지점에 도달했음을 기록한다(reached=false면 취소). 같은 값이면 상태를 그대로 돌려준다. */
export function reduceSavePoint(
  s: ProgressState,
  courseId: string,
  lessonId: string,
  savePointId: string,
  reached = true,
): ProgressState {
  const current = baseLesson(s, courseId, lessonId);
  const list = current.savePoints ?? [];
  if (list.includes(savePointId) === reached) return s;
  const savePoints = reached ? [...list, savePointId] : list.filter((id) => id !== savePointId);
  return withLesson(s, { ...current, savePoints });
}

const CHECK_KEYS = ["verified", "safeToUpload", "saved"] as const;

/** 확인 3분 체크를 합쳐 기록한다. 바뀐 항목이 없으면 상태를 그대로 돌려준다. */
export function reduceCheck(
  s: ProgressState,
  courseId: string,
  lessonId: string,
  patch: CheckPatch,
): ProgressState {
  const current = baseLesson(s, courseId, lessonId);
  const prev = current.check;
  const changed = CHECK_KEYS.some((k) => k in patch && patch[k] !== prev?.[k]);
  if (!changed) return s;
  return withLesson(s, { ...current, check: { ...prev, ...patch, at: now() } });
}

export function reduceComplete(s: ProgressState, courseId: string, lessonId: string): ProgressState {
  const current = baseLesson(s, courseId, lessonId);
  if (current.completedAt) return s;
  return withLesson(s, { ...current, completedAt: now() });
}

export function reduceBadge(s: ProgressState, courseId: string): ProgressState {
  if (s.badges[courseId]) return s;
  return { ...s, badges: { ...s.badges, [courseId]: { earnedAt: now() } } };
}

export function reduceWaitlist(s: ProgressState, courseId: string): ProgressState {
  const waitlist = s.waitlist.includes(courseId)
    ? s.waitlist.filter((id) => id !== courseId)
    : [...s.waitlist, courseId];
  return { ...s, waitlist };
}

export function reduceBookmark(s: ProgressState, item: Omit<BookmarkItem, "at">): ProgressState {
  const same = (b: BookmarkItem): boolean => b.type === item.type && b.id === item.id;
  const bookmarks = s.bookmarks.some(same)
    ? s.bookmarks.filter((b) => !same(b))
    : [{ ...item, at: now() }, ...s.bookmarks].slice(0, MAX_BOOKMARKS);
  return { ...s, bookmarks };
}
