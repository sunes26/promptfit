import { describe, expect, it } from "vitest";
import { MAX_ACTIVE_DAYS } from "@/lib/progress/activity";
import { mergeProgress, sameProgress } from "@/lib/progress/merge";
import { MAX_BOOKMARKS } from "@/lib/progress/reducers";
import type { BookmarkItem, LessonProgress, ProgressState } from "@/lib/progress/types";

function state(patch: Partial<ProgressState> = {}): ProgressState {
  return { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [], ...patch };
}

function lesson(id: string, patch: Partial<LessonProgress> = {}): LessonProgress {
  return { lessonId: id, courseId: "beginner", tabsSeen: [], ...patch };
}

const T1 = "2026-12-01T01:00:00.000Z";
const T2 = "2026-12-02T01:00:00.000Z";
const T3 = "2026-12-03T01:00:00.000Z";

describe("mergeProgress: 강의 기록", () => {
  it("한쪽에만 있는 강의는 그대로 가져온다", () => {
    const a = state({ lessons: { l1: lesson("l1", { completedAt: T1 }) } });
    const b = state({ lessons: { l2: lesson("l2", { tabsSeen: ["concept"] }) } });
    const merged = mergeProgress(a, b);
    expect(Object.keys(merged.lessons).sort()).toEqual(["l1", "l2"]);
    expect(merged.lessons.l1.completedAt).toBe(T1);
  });

  it("완료·퀴즈 통과 시각은 더 이른 쪽, 본 탭은 합집합(중복 없이)", () => {
    const a = state({ lessons: { l1: lesson("l1", { tabsSeen: ["concept", "quiz"], completedAt: T2, quizPassedAt: T1 }) } });
    const b = state({ lessons: { l1: lesson("l1", { tabsSeen: ["quiz", "example"], completedAt: T1 }) } });
    const l = mergeProgress(a, b).lessons.l1;
    expect(l.completedAt).toBe(T1);
    expect(l.quizPassedAt).toBe(T1);
    // 순서는 탭 정의 순서로 맞춘다(어느 쪽을 먼저 넣어도 같은 결과).
    expect(l.tabsSeen).toEqual(["concept", "example", "quiz"]);
  });

  it("마지막 퀴즈·확인 3분은 더 늦게 남긴 쪽 통째로", () => {
    const a = state({
      lessons: {
        l1: lesson("l1", {
          lastQuiz: { answers: { q1: "a" }, correctIds: [], at: T3 },
          check: { verified: true, at: T1 },
        }),
      },
    });
    const b = state({
      lessons: {
        l1: lesson("l1", {
          lastQuiz: { answers: { q1: "b" }, correctIds: ["q1"], at: T2 },
          check: { saved: true, at: T2 },
        }),
      },
    });
    const l = mergeProgress(a, b).lessons.l1;
    expect(l.lastQuiz?.answers.q1).toBe("a");
    expect(l.check).toEqual({ saved: true, at: T2 });
  });

  it("저장 지점은 합집합, 자가 점검은 문항마다 큰 값", () => {
    const a = state({ lessons: { l1: lesson("l1", { savePoints: ["s1"], selfChecks: { q1: 2, q2: 1 } }) } });
    const b = state({ lessons: { l1: lesson("l1", { savePoints: ["s2", "s1"], selfChecks: { q1: 1, q3: 4 } }) } });
    const l = mergeProgress(a, b).lessons.l1;
    expect(l.savePoints).toEqual(["s1", "s2"]);
    expect(l.selfChecks).toEqual({ q1: 2, q2: 1, q3: 4 });
  });

  it("없는 선택 필드는 만들지 않는다", () => {
    const l = mergeProgress(state({ lessons: { l1: lesson("l1") } }), state()).lessons.l1;
    expect(l).toEqual(lesson("l1"));
  });
});

describe("mergeProgress: 강의 밖 기록", () => {
  it("멈춘 곳은 과정마다 더 늦은 쪽, 배지는 더 이른 획득 시각", () => {
    const pos = (at: string, lessonId: string) => ({ lessonId, lessonSlug: lessonId, lessonTitle: "t", order: 1, tab: "concept" as const, at });
    const a = state({ lastPosition: { beginner: pos(T1, "l1") }, badges: { beginner: { earnedAt: T2 } } });
    const b = state({ lastPosition: { beginner: pos(T2, "l2"), expert: pos(T1, "x1") }, badges: { beginner: { earnedAt: T1 } } });
    const m = mergeProgress(a, b);
    expect(m.lastPosition.beginner.lessonId).toBe("l2");
    expect(m.lastPosition.expert.lessonId).toBe("x1");
    expect(m.badges.beginner.earnedAt).toBe(T1);
  });

  it("알림 신청은 합집합, 북마크는 (종류,id)로 중복 없이(처음 담은 시각) 최근 순 200개", () => {
    const bm = (id: string, at: string): BookmarkItem => ({ type: "lesson", id, href: `/l/${id}`, title: id, at });
    const a = state({ waitlist: ["c1"], bookmarks: [bm("x", T1), bm("y", T3)] });
    const b = state({ waitlist: ["c2", "c1"], bookmarks: [bm("x", T2), bm("z", T2)] });
    const m = mergeProgress(a, b);
    expect(m.waitlist).toEqual(["c1", "c2"]);
    expect(m.bookmarks.map((x) => x.id)).toEqual(["y", "z", "x"]);
    expect(m.bookmarks.find((x) => x.id === "x")?.at).toBe(T1);

    const many = state({ bookmarks: Array.from({ length: MAX_BOOKMARKS }, (_, i) => bm(`a${i}`, T1)) });
    const more = state({ bookmarks: Array.from({ length: 10 }, (_, i) => bm(`b${i}`, T3)) });
    const capped = mergeProgress(many, more);
    expect(capped.bookmarks).toHaveLength(MAX_BOOKMARKS);
    expect(capped.bookmarks[0].id).toBe("b0");
  });

  it("학습한 날은 합집합·정렬, 최근 400일만", () => {
    const m = mergeProgress(state({ activeDays: ["2026-12-03", "2026-12-01"] }), state({ activeDays: ["2026-12-02", "2026-12-01"] }));
    expect(m.activeDays).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);

    const day = (i: number) => new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
    const a = state({ activeDays: Array.from({ length: MAX_ACTIVE_DAYS }, (_, i) => day(i)) });
    const b = state({ activeDays: Array.from({ length: 5 }, (_, i) => day(MAX_ACTIVE_DAYS + i)) });
    const capped = mergeProgress(a, b).activeDays ?? [];
    expect(capped).toHaveLength(MAX_ACTIVE_DAYS);
    expect(capped[capped.length - 1]).toBe(day(MAX_ACTIVE_DAYS + 4));
  });

  it("둘 다 activeDays가 없으면 필드를 만들지 않는다", () => {
    expect("activeDays" in mergeProgress(state(), state())).toBe(false);
  });
});

describe("mergeProgress: 성질", () => {
  const a = state({
    lessons: { l1: lesson("l1", { tabsSeen: ["concept"], completedAt: T2, savePoints: ["s1"] }) },
    waitlist: ["c1"],
    activeDays: ["2026-12-01"],
  });
  const b = state({
    lessons: { l1: lesson("l1", { tabsSeen: ["quiz"], completedAt: T1 }), l2: lesson("l2") },
    waitlist: ["c2"],
    activeDays: ["2026-12-02"],
  });

  it("멱등: 같은 상태를 합쳐도 같다", () => {
    expect(sameProgress(mergeProgress(a, a), a)).toBe(true);
  });

  it("교환: 순서를 바꿔도 같은 내용", () => {
    expect(sameProgress(mergeProgress(a, b), mergeProgress(b, a))).toBe(true);
  });

  it("빈 상태와 합치면 그대로", () => {
    expect(sameProgress(mergeProgress(a, state()), a)).toBe(true);
  });

  it("입력을 바꾸지 않는다", () => {
    const before = JSON.stringify(a);
    mergeProgress(a, b);
    expect(JSON.stringify(a)).toBe(before);
  });
});

describe("sameProgress", () => {
  it("키 순서가 달라도 같은 내용이면 true, 다르면 false", () => {
    const x = state({ waitlist: ["a"], badges: { c: { earnedAt: T1 }, d: { earnedAt: T2 } } });
    const y = state({ badges: { d: { earnedAt: T2 }, c: { earnedAt: T1 } }, waitlist: ["a"] });
    expect(sameProgress(x, y)).toBe(true);
    expect(sameProgress(x, state())).toBe(false);
  });
});
