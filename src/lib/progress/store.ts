import { reportError } from "@/lib/monitoring";
import {
  reduceBadge,
  reduceBookmark,
  reduceCheck,
  reduceComplete,
  reduceQuiz,
  reduceRemoveBookmarks,
  reduceSavePoint,
  reduceSelfCheck,
  reduceTabSeen,
  reduceWaitlist,
} from "./reducers";
import { parseProgress } from "./schema";
import type { BookmarkItem, CheckPatch, LessonRef, ProgressState, QuizResult, TabId } from "./types";

export const STORAGE_KEY = "promptfit:progress:v1";

export const EMPTY_PROGRESS: ProgressState = Object.freeze({
  version: 1,
  lessons: Object.freeze({}),
  lastPosition: Object.freeze({}),
  badges: Object.freeze({}),
  waitlist: Object.freeze([]) as unknown as string[],
  bookmarks: Object.freeze([]) as unknown as BookmarkItem[],
}) as ProgressState;

let current: ProgressState | null = null;
let listening = false;
const listeners = new Set<() => void>();

const isBrowser = (): boolean => typeof window !== "undefined";

function readStorage(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return EMPTY_PROGRESS;
    return parseProgress(JSON.parse(raw));
  } catch (error) {
    reportError(error, { scope: "progress.read" });
    return EMPTY_PROGRESS;
  }
}

function writeStorage(state: ProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    reportError(error, { scope: "progress.write" });
  }
}

function emit(): void {
  listeners.forEach((cb) => cb());
}

function getSnapshot(): ProgressState {
  if (!isBrowser()) return EMPTY_PROGRESS;
  if (current === null) current = readStorage();
  return current;
}

function getServerSnapshot(): ProgressState {
  return EMPTY_PROGRESS;
}

function update(fn: (s: ProgressState) => ProgressState): ProgressState {
  const prev = getSnapshot();
  const next = fn(prev);
  if (next === prev || !isBrowser()) return prev;
  current = next;
  writeStorage(next);
  emit();
  return next;
}

function onStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== STORAGE_KEY) return;
  current = readStorage();
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (isBrowser() && !listening) {
    window.addEventListener("storage", onStorage);
    listening = true;
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && listening) {
      window.removeEventListener("storage", onStorage);
      listening = false;
    }
  };
}

function isBookmarked(type: BookmarkItem["type"], id: string): boolean {
  return getSnapshot().bookmarks.some((b) => b.type === type && b.id === id);
}

export const progressStore = {
  getSnapshot,
  getServerSnapshot,
  subscribe,
  markTabSeen(courseId: string, lesson: LessonRef, tab: TabId): void {
    update((s) => reduceTabSeen(s, courseId, lesson, tab));
  },
  recordQuiz(courseId: string, lessonId: string, r: QuizResult): void {
    update((s) => reduceQuiz(s, courseId, lessonId, r));
  },
  saveSelfCheck(courseId: string, lessonId: string, questionId: string, checked: number): void {
    update((s) => reduceSelfCheck(s, courseId, lessonId, questionId, checked));
  },
  markSavePoint(courseId: string, lessonId: string, savePointId: string, reached = true): void {
    update((s) => reduceSavePoint(s, courseId, lessonId, savePointId, reached));
  },
  saveCheck(courseId: string, lessonId: string, patch: CheckPatch): void {
    update((s) => reduceCheck(s, courseId, lessonId, patch));
  },
  completeLesson(courseId: string, lessonId: string): void {
    update((s) => reduceComplete(s, courseId, lessonId));
  },
  awardBadge(courseId: string): boolean {
    const before = getSnapshot();
    return update((s) => reduceBadge(s, courseId)) !== before;
  },
  toggleWaitlist(courseId: string): boolean {
    return update((s) => reduceWaitlist(s, courseId)).waitlist.includes(courseId);
  },
  toggleBookmark(item: Omit<BookmarkItem, "at">): boolean {
    update((s) => reduceBookmark(s, item));
    return isBookmarked(item.type, item.id);
  },
  isBookmarked,
  /** 한 종류의 북마크를 뺀다(ids를 주면 그것만). 보관함으로 옮긴 프롬프트 북마크를 정리할 때 쓴다. */
  removeBookmarks(type: BookmarkItem["type"], ids?: readonly string[]): void {
    update((s) => reduceRemoveBookmarks(s, type, ids));
  },
  /** 계정 동기화(sync.ts)가 계정 기록이나 합친 기록으로 바꿀 때만 쓴다. */
  replaceAll(next: ProgressState): void {
    update(() => next);
  },
  reset(): void {
    // EMPTY_PROGRESS와 같은 객체면 변경으로 보지 않으므로 새 객체로 교체한다.
    update(() => ({ version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] }));
  },
};
