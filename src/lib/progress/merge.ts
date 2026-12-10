import { normalizeDays } from "./activity";
import { MAX_BOOKMARKS } from "./reducers";
import type { BookmarkItem, LastPosition, LessonProgress, ProgressState, TabId } from "./types";

/*
 * 두 학습 기록을 하나로 합친다(로그인할 때 이 브라우저 기록 + 계정 기록, 두 기기가 동시에 저장했을 때).
 * 규칙은 "어느 쪽에서 했든 한 번 한 학습은 남는다"이다. 순서를 바꿔 합쳐도, 같은 것을 여러 번 합쳐도 결과가 같다.
 *
 * - 강의: lessonId별로 합친다.
 *   - 본 탭·저장 지점: 합집합(탭 정의 순서 / 문자 순서로 정렬)
 *   - 완료·퀴즈 통과 시각: 더 이른 쪽(처음 해낸 날)
 *   - 마지막 퀴즈·확인 3분: 더 늦게 남긴 쪽을 통째로
 *   - 자가 점검: 문항마다 큰 값
 * - 멈춘 곳: 과정마다 더 늦은 쪽. 배지: 더 이른 획득 시각.
 * - 알림 신청: 합집합(정렬). 북마크: (종류, id)로 하나만 두고 처음 담은 시각을 남긴 뒤 최근 순 MAX_BOOKMARKS개.
 * - 학습한 날: 합집합, 최근 MAX_ACTIVE_DAYS개.
 *
 * 합집합이라 "지운 것"(북마크 해제·저장 지점 취소·알림 신청 취소)은 다른 기기의 옛 기록과 합쳐질 때 되살아날 수 있다.
 * 그래서 서버는 같은 기준 버전에서 온 저장은 합치지 않고 그대로 교체한다(src/lib/progress/sync-rules.ts).
 */

const TAB_ORDER: readonly TabId[] = ["concept", "example", "practice", "quiz", "today", "check"];

type Timed = { at: string };

/** 시각이 같으면 내용 문자열로 정해 어느 쪽을 먼저 넣어도 같은 값을 고른다. */
function later<T extends Timed>(a: T | undefined, b: T | undefined): T | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.at !== b.at) return a.at > b.at ? a : b;
  return canonical(a) >= canonical(b) ? a : b;
}

function earlier(a: string | undefined, b: string | undefined): string | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return a <= b ? a : b;
}

function sortedUnion(a: readonly string[] | undefined, b: readonly string[] | undefined): string[] {
  return [...new Set([...(a ?? []), ...(b ?? [])])].sort();
}

function mergeSelfChecks(
  a: Record<string, number> | undefined,
  b: Record<string, number> | undefined,
): Record<string, number> | undefined {
  if (!a) return b ? { ...b } : undefined;
  if (!b) return { ...a };
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return Object.fromEntries(keys.map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]));
}

function mergeLesson(a: LessonProgress | undefined, b: LessonProgress | undefined): LessonProgress {
  if (!a || !b) return (a ?? b) as LessonProgress;
  const seen = new Set([...a.tabsSeen, ...b.tabsSeen]);
  const quizPassedAt = earlier(a.quizPassedAt, b.quizPassedAt);
  const completedAt = earlier(a.completedAt, b.completedAt);
  const lastQuiz = later(a.lastQuiz, b.lastQuiz);
  const check = later(a.check, b.check);
  const savePoints = a.savePoints || b.savePoints ? sortedUnion(a.savePoints, b.savePoints) : undefined;
  const selfChecks = mergeSelfChecks(a.selfChecks, b.selfChecks);
  return {
    lessonId: a.lessonId,
    courseId: a.courseId,
    tabsSeen: TAB_ORDER.filter((t) => seen.has(t)),
    ...(quizPassedAt !== undefined ? { quizPassedAt } : {}),
    ...(completedAt !== undefined ? { completedAt } : {}),
    ...(lastQuiz !== undefined ? { lastQuiz } : {}),
    ...(savePoints !== undefined ? { savePoints } : {}),
    ...(check !== undefined ? { check } : {}),
    ...(selfChecks !== undefined ? { selfChecks } : {}),
  };
}

function mergeRecord<T>(
  a: Record<string, T>,
  b: Record<string, T>,
  pick: (x: T | undefined, y: T | undefined) => T,
): Record<string, T> {
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return Object.fromEntries(keys.map((k) => [k, pick(a[k], b[k])]));
}

function mergeBookmarks(a: readonly BookmarkItem[], b: readonly BookmarkItem[]): BookmarkItem[] {
  const byKey = new Map<string, BookmarkItem>();
  for (const item of [...a, ...b]) {
    const key = `${item.type}:${item.id}`;
    const prev = byKey.get(key);
    // 처음 담은 시각을 남긴다. 시각이 같으면 내용 문자열로 정한다.
    if (!prev || item.at < prev.at || (item.at === prev.at && canonical(item) < canonical(prev))) {
      byKey.set(key, item);
    }
  }
  return [...byKey.entries()]
    .sort(([ka, x], [kb, y]) => (x.at !== y.at ? (x.at > y.at ? -1 : 1) : ka < kb ? -1 : 1))
    .map(([, item]) => item)
    .slice(0, MAX_BOOKMARKS);
}

export function mergeProgress(a: ProgressState, b: ProgressState): ProgressState {
  const hasDays = a.activeDays !== undefined || b.activeDays !== undefined;
  return {
    version: 1,
    lessons: mergeRecord(a.lessons, b.lessons, mergeLesson),
    lastPosition: mergeRecord(a.lastPosition, b.lastPosition, (x, y) => later<LastPosition>(x, y) as LastPosition),
    badges: mergeRecord(a.badges, b.badges, (x, y) => ({
      earnedAt: earlier(x?.earnedAt, y?.earnedAt) as string,
    })),
    waitlist: sortedUnion(a.waitlist, b.waitlist),
    bookmarks: mergeBookmarks(a.bookmarks, b.bookmarks),
    ...(hasDays ? { activeDays: normalizeDays([...(a.activeDays ?? []), ...(b.activeDays ?? [])]) } : {}),
  };
}

/** 키 순서와 무관한 문자열. 같은 내용이면 같은 값이다. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)))
      : v,
  );
}

export function sameProgress(a: ProgressState, b: ProgressState): boolean {
  return canonical(a) === canonical(b);
}
