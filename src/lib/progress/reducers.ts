import { addActiveDay, kstDay } from "./activity";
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

/** at이 속한 한국 날짜를 학습한 날로 기록한다. 이미 있으면 상태를 그대로 돌려준다. */
function touchDay(s: ProgressState, at: string): ProgressState {
  const day = kstDay(at);
  if (day === null || s.activeDays?.includes(day)) return s;
  const next = addActiveDay(s.activeDays, day);
  // 상한에 걸려 더한 날이 바로 잘려 나가면(시계가 과거로 돌아간 기기) 바뀐 게 없다.
  if (!next.includes(day)) return s;
  return { ...s, activeDays: [...next] };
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
  const at = now();
  const current = baseLesson(s, courseId, lesson.id);
  const pos = s.lastPosition[courseId];
  const seen = current.tabsSeen.includes(tab);
  // 같은 자리를 다시 열어도 그날 처음이면 학습한 날로 남긴다.
  if (seen && pos?.lessonId === lesson.id && pos.tab === tab) return touchDay(s, at);
  const withTabs = seen ? s : withLesson(s, { ...current, tabsSeen: [...current.tabsSeen, tab] });
  return touchDay({
    ...withTabs,
    lastPosition: {
      ...withTabs.lastPosition,
      [courseId]: {
        lessonId: lesson.id,
        lessonSlug: lesson.slug,
        lessonTitle: lesson.title,
        order: lesson.order,
        tab,
        at,
      },
    },
  }, at);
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
  const next = withLesson(s, {
    ...current,
    ...(quizPassedAt ? { quizPassedAt } : {}),
    lastQuiz: { answers: { ...r.answers }, correctIds: [...r.correctIds], at },
  });
  return touchDay(next, at);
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
  return touchDay(withLesson(s, { ...current, selfChecks: { ...current.selfChecks, [questionId]: count } }), now());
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
  const next = withLesson(s, { ...current, savePoints });
  return reached ? touchDay(next, now()) : next;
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
  const at = now();
  return touchDay(withLesson(s, { ...current, check: { ...prev, ...patch, at } }), at);
}

export function reduceComplete(s: ProgressState, courseId: string, lessonId: string): ProgressState {
  const current = baseLesson(s, courseId, lessonId);
  if (current.completedAt) return s;
  const at = now();
  return touchDay(withLesson(s, { ...current, completedAt: at }), at);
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

/** 한 종류의 북마크를 모두(또는 ids에 든 것만) 뺀 새 상태. 뺄 것이 없으면 같은 객체를 돌려준다. */
export function reduceRemoveBookmarks(
  s: ProgressState,
  type: BookmarkItem["type"],
  ids?: readonly string[],
): ProgressState {
  const drop = ids ? new Set(ids) : null;
  const bookmarks = s.bookmarks.filter((b) => !(b.type === type && (drop === null || drop.has(b.id))));
  return bookmarks.length === s.bookmarks.length ? s : { ...s, bookmarks };
}
