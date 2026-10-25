import type {
  BookmarkItem,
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
