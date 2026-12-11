import { beforeEach, describe, expect, it, vi } from "vitest";
import { courseProgress, lessonStatus } from "@/lib/progress/selectors";
import type { ProgressState } from "@/lib/progress/types";

type StoreModule = typeof import("@/lib/progress/store");

const KEY = "promptfit:progress:v1";
const lesson = (n: number) => ({ id: `l${n}`, slug: `lesson-${n}`, title: `강의 ${n}`, order: n });

async function freshStore(): Promise<StoreModule> {
  vi.resetModules();
  return import("@/lib/progress/store");
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("progressStore persistence", () => {
  it("round-trips through localStorage", async () => {
    const a = await freshStore();
    a.progressStore.markTabSeen("c1", lesson(1), "concept");
    a.progressStore.completeLesson("c1", "l1");
    a.progressStore.toggleWaitlist("c2");

    const b = await freshStore();
    const s = b.progressStore.getSnapshot();
    expect(s.lessons.l1?.tabsSeen).toEqual(["concept"]);
    expect(s.lessons.l1?.completedAt).toBeTruthy();
    expect(s.waitlist).toEqual(["c2"]);
    expect(s.lastPosition.c1?.lessonSlug).toBe("lesson-1");
  });

  it("returns EMPTY_PROGRESS for empty, corrupt or unknown-version storage", async () => {
    for (const raw of ["not json", JSON.stringify({ version: 2 }), JSON.stringify({ version: 1, lessons: 3 })]) {
      window.localStorage.setItem(KEY, raw);
      const m = await freshStore();
      expect(m.progressStore.getSnapshot()).toBe(m.EMPTY_PROGRESS);
    }
    window.localStorage.removeItem(KEY);
    const m = await freshStore();
    expect(m.progressStore.getSnapshot()).toBe(m.EMPTY_PROGRESS);
  });

  it("keeps snapshot referentially stable until a change", async () => {
    const m = await freshStore();
    const first = m.progressStore.getSnapshot();
    expect(m.progressStore.getSnapshot()).toBe(first);
    m.progressStore.markTabSeen("c1", lesson(1), "concept");
    const second = m.progressStore.getSnapshot();
    expect(second).not.toBe(first);
    m.progressStore.markTabSeen("c1", lesson(1), "concept");
    expect(m.progressStore.getSnapshot()).toBe(second);
  });

  it("server snapshot is the frozen EMPTY_PROGRESS", async () => {
    const m = await freshStore();
    expect(m.progressStore.getServerSnapshot()).toBe(m.EMPTY_PROGRESS);
    expect(Object.isFrozen(m.EMPTY_PROGRESS)).toBe(true);
  });
});

describe("progressStore mutations", () => {
  it("completeLesson is idempotent and keeps first completedAt", async () => {
    vi.useFakeTimers();
    const { progressStore } = await freshStore();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    progressStore.completeLesson("c1", "l1");
    const first = progressStore.getSnapshot().lessons.l1?.completedAt;
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    progressStore.completeLesson("c1", "l1");
    expect(progressStore.getSnapshot().lessons.l1?.completedAt).toBe(first);
    vi.useRealTimers();
  });

  it("markTabSeen dedupes tabs and updates lastPosition", async () => {
    const { progressStore } = await freshStore();
    progressStore.markTabSeen("c1", lesson(1), "concept");
    progressStore.markTabSeen("c1", lesson(1), "example");
    progressStore.markTabSeen("c1", lesson(1), "concept");
    const s = progressStore.getSnapshot();
    expect(s.lessons.l1?.tabsSeen).toEqual(["concept", "example"]);
    expect(s.lastPosition.c1?.tab).toBe("concept");
    progressStore.markTabSeen("c1", lesson(2), "quiz");
    expect(progressStore.getSnapshot().lastPosition.c1).toMatchObject({ lessonId: "l2", order: 2 });
  });

  it("recordQuiz sets quizPassedAt only when all correct and keeps it", async () => {
    const { progressStore } = await freshStore();
    progressStore.recordQuiz("c1", "l1", { answers: { q1: "a" }, correctIds: [], allCorrect: false });
    expect(progressStore.getSnapshot().lessons.l1?.quizPassedAt).toBeUndefined();
    progressStore.recordQuiz("c1", "l1", { answers: { q1: "b" }, correctIds: ["q1"], allCorrect: true });
    const passed = progressStore.getSnapshot().lessons.l1?.quizPassedAt;
    expect(passed).toBeTruthy();
    progressStore.recordQuiz("c1", "l1", { answers: { q1: "a" }, correctIds: [], allCorrect: false });
    expect(progressStore.getSnapshot().lessons.l1?.quizPassedAt).toBe(passed);
  });

  it("awardBadge returns true only the first time", async () => {
    const { progressStore } = await freshStore();
    expect(progressStore.awardBadge("c1")).toBe(true);
    expect(progressStore.awardBadge("c1")).toBe(false);
  });

  it("toggleWaitlist returns the new state", async () => {
    const { progressStore } = await freshStore();
    expect(progressStore.toggleWaitlist("c1")).toBe(true);
    expect(progressStore.toggleWaitlist("c1")).toBe(false);
    expect(progressStore.getSnapshot().waitlist).toEqual([]);
  });

  it("bookmarks: newest first, unique, toggle, capped at 200", async () => {
    const { progressStore } = await freshStore();
    const item = (id: string) => ({ type: "guide" as const, id, href: `/g/${id}`, title: id });
    expect(progressStore.toggleBookmark(item("a"))).toBe(true);
    progressStore.toggleBookmark(item("b"));
    expect(progressStore.getSnapshot().bookmarks.map((b) => b.id)).toEqual(["b", "a"]);
    expect(progressStore.isBookmarked("guide", "a")).toBe(true);
    expect(progressStore.toggleBookmark(item("a"))).toBe(false);
    expect(progressStore.isBookmarked("guide", "a")).toBe(false);
    for (let i = 0; i < 210; i++) progressStore.toggleBookmark(item(`x${i}`));
    const list = progressStore.getSnapshot().bookmarks;
    expect(list).toHaveLength(200);
    expect(list[0]?.id).toBe("x209");
  });

  it("removeBookmarks: 한 종류만(또는 지정한 id만) 빼고 나머지는 둔다", async () => {
    const { progressStore } = await freshStore();
    const add = (type: "prompt" | "guide", id: string) => progressStore.toggleBookmark({ type, id, href: `/x/${id}`, title: id });
    add("prompt", "p1");
    add("prompt", "p2");
    add("guide", "g1");
    progressStore.removeBookmarks("prompt", ["p1"]);
    expect(progressStore.getSnapshot().bookmarks.map((b) => b.id).sort()).toEqual(["g1", "p2"]);
    progressStore.removeBookmarks("prompt");
    expect(progressStore.getSnapshot().bookmarks.map((b) => b.id)).toEqual(["g1"]);
    const before = progressStore.getSnapshot();
    progressStore.removeBookmarks("prompt");
    expect(progressStore.getSnapshot()).toBe(before);
  });

  it("reset clears everything and persists", async () => {
    const { progressStore } = await freshStore();
    progressStore.awardBadge("c1");
    progressStore.reset();
    expect(progressStore.getSnapshot().badges).toEqual({});
    const again = await freshStore();
    expect(again.progressStore.getSnapshot().badges).toEqual({});
  });

  it("notifies subscribers and stops after unsubscribe", async () => {
    const { progressStore } = await freshStore();
    const cb = vi.fn();
    const off = progressStore.subscribe(cb);
    progressStore.awardBadge("c1");
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    progressStore.awardBadge("c2");
    expect(cb).toHaveBeenCalledTimes(1);
  });
});

describe("cross-tab storage event", () => {
  it("reloads state and notifies on storage events", async () => {
    const { progressStore } = await freshStore();
    const cb = vi.fn();
    const off = progressStore.subscribe(cb);
    expect(progressStore.getSnapshot().waitlist).toEqual([]);

    const next: ProgressState = {
      version: 1,
      lessons: {},
      lastPosition: {},
      badges: {},
      waitlist: ["other-tab"],
      bookmarks: [],
    };
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
    expect(cb).toHaveBeenCalledTimes(1);
    expect(progressStore.getSnapshot().waitlist).toEqual(["other-tab"]);

    window.dispatchEvent(new StorageEvent("storage", { key: "unrelated" }));
    expect(cb).toHaveBeenCalledTimes(1);
    off();
  });
});

describe("selectors", () => {
  const base: ProgressState = {
    version: 1,
    lessons: {
      l1: { lessonId: "l1", courseId: "c", tabsSeen: ["concept"], completedAt: "t" },
      l2: { lessonId: "l2", courseId: "c", tabsSeen: ["concept"] },
    },
    lastPosition: {},
    badges: {},
    waitlist: [],
    bookmarks: [],
  };

  it("lessonStatus", () => {
    expect(lessonStatus(base, "l1")).toBe("done");
    expect(lessonStatus(base, "l2")).toBe("started");
    expect(lessonStatus(base, "l3")).toBe("todo");
  });

  it("courseProgress picks first not-done lesson in order", () => {
    expect(courseProgress(base, "c", ["l1", "l2", "l3"])).toEqual({
      done: 1,
      total: 3,
      nextLessonId: "l2",
      complete: false,
    });
  });

  it("courseProgress is complete when all done", () => {
    const all: ProgressState = {
      ...base,
      lessons: { ...base.lessons, l2: { lessonId: "l2", courseId: "c", tabsSeen: [], completedAt: "t" } },
    };
    const r = courseProgress(all, "c", ["l1", "l2"]);
    expect(r.complete).toBe(true);
    expect(r.nextLessonId).toBeUndefined();
    expect(courseProgress(all, "c", []).complete).toBe(false);
  });
});

describe("parseProgress (hand-written validator)", () => {
  const valid = {
    version: 1,
    lessons: {
      l1: {
        lessonId: "l1",
        courseId: "c",
        tabsSeen: ["concept", "quiz"],
        completedAt: "2026-10-01T00:00:00.000Z",
        lastQuiz: { answers: { q1: "a" }, correctIds: ["q1"], at: "2026-10-01T00:00:00.000Z" },
      },
    },
    lastPosition: {
      c: { lessonId: "l1", lessonSlug: "s", lessonTitle: "t", order: 1, tab: "quiz", at: "x" },
    },
    badges: { c: { earnedAt: "x" } },
    waitlist: ["c2"],
    bookmarks: [{ type: "guide", id: "g", href: "/g", title: "G", at: "x" }],
  };

  it("accepts a valid state unchanged", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    expect(parseProgress(valid)).toEqual(valid);
  });

  it.each([
    ["non-numeric order", { ...valid, lastPosition: { c: { ...valid.lastPosition.c, order: "1" } } }],
    ["bad bookmark type", { ...valid, bookmarks: [{ ...valid.bookmarks[0], type: "x" }] }],
    ["array for record", { ...valid, badges: [] }],
    ["missing field", { ...valid, waitlist: undefined }],
  ])("rejects %s", async (_label, raw) => {
    const { parseProgress, ProgressParseError } = await import("@/lib/progress/schema");
    expect(() => parseProgress(raw)).toThrow(ProgressParseError);
  });
});

/* ---------- 규격 v2(C1): 옛 저장값 호환과 새 값 허용 ---------- */

const T = "2026-10-01T00:00:00.000Z";
const BEGINNER_IDS = Array.from({ length: 10 }, (_, i) => `beginner-${String(i + 1).padStart(2, "0")}`);

/** 규격 v2 이전 코드가 실제로 저장하던 모양 그대로(새 필드 없음). */
function legacyLesson(id: string, extra: Record<string, unknown> = {}) {
  return { lessonId: id, courseId: "beginner", tabsSeen: ["concept", "example", "practice", "quiz"], ...extra };
}

/** 사용자가 10강을 모두 마치고 수료 배지까지 받은 저장값 */
const LEGACY_COMPLETED = {
  version: 1,
  lessons: Object.fromEntries(
    BEGINNER_IDS.map((id) => [
      id,
      legacyLesson(id, {
        quizPassedAt: T,
        completedAt: T,
        lastQuiz: { answers: { q1: "b", q2: "b" }, correctIds: ["q1", "q2"], at: T },
      }),
    ]),
  ),
  lastPosition: {
    beginner: {
      lessonId: "beginner-10",
      lessonSlug: "safe-use-next-steps",
      lessonTitle: "안전하게 쓰기와 다음 단계",
      order: 10,
      tab: "quiz",
      at: T,
    },
  },
  badges: { beginner: { earnedAt: T } },
  waitlist: ["intermediate"],
  bookmarks: [{ type: "lesson", id: "beginner-03", href: "/courses/beginner/be-specific", title: "구체적으로", at: T }],
};

/** 03강만 듣고 있는 사용자(마지막 위치가 옛 탭 concept) */
const LEGACY_IN_PROGRESS = {
  version: 1,
  lessons: { "beginner-03": { lessonId: "beginner-03", courseId: "beginner", tabsSeen: ["concept"] } },
  lastPosition: {
    beginner: {
      lessonId: "beginner-03",
      lessonSlug: "be-specific",
      lessonTitle: "좋은 질문의 기본",
      order: 3,
      tab: "concept",
      at: T,
    },
  },
  badges: {},
  waitlist: [],
  bookmarks: [],
};

const LEGACY_EMPTY = { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] };

describe("옛 진도 저장값(규격 v2 이전)이 새 검사기를 통과한다", () => {
  it.each([
    ["10강 완료 + 수료 배지", LEGACY_COMPLETED],
    ["03강 진행 중, lastPosition.tab = concept", LEGACY_IN_PROGRESS],
    ["빈 저장값", LEGACY_EMPTY],
  ])("parseProgress가 %s를 그대로 돌려준다(새 필드를 덧붙이지 않는다)", async (_label, raw) => {
    const { parseProgress } = await import("@/lib/progress/schema");
    expect(parseProgress(raw)).toEqual(raw);
  });

  it("localStorage의 옛 저장값을 스토어가 버리지 않고 읽는다", async () => {
    window.localStorage.setItem(KEY, JSON.stringify(LEGACY_COMPLETED));
    const m = await freshStore();
    const s = m.progressStore.getSnapshot();
    expect(s).not.toBe(m.EMPTY_PROGRESS);
    expect(Object.keys(s.lessons)).toHaveLength(10);
    expect(s.badges.beginner?.earnedAt).toBe(T);
    expect(s.waitlist).toEqual(["intermediate"]);
    expect(courseProgress(s, "beginner", BEGINNER_IDS).complete).toBe(true);
    expect(lessonStatus(s, "beginner-07")).toBe("done");
  });

  it("옛 진도 위에서 새 동작을 해도 기존 값이 남는다(03강 진행 중 → 퀴즈 탭 열기)", async () => {
    window.localStorage.setItem(KEY, JSON.stringify(LEGACY_IN_PROGRESS));
    const m = await freshStore();
    m.progressStore.markTabSeen("beginner", { id: "beginner-03", slug: "be-specific", title: "t", order: 3 }, "quiz");
    const lesson = m.progressStore.getSnapshot().lessons["beginner-03"];
    expect(lesson?.tabsSeen).toEqual(["concept", "quiz"]);
    expect(lessonStatus(m.progressStore.getSnapshot(), "beginner-03")).toBe("started");
  });

  it("옛 저장값으로 코스 진도(deriveCourseView)가 같은 결과를 낸다", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    const { deriveCourseView } = await import("@/components/learn/course-progress");
    const lessons = BEGINNER_IDS.map((id, i) => ({ id, slug: `s${i + 1}`, title: `t${i + 1}`, order: i + 1 }));
    const input = {
      courseId: "beginner",
      courseSlug: "beginner",
      courseTitle: "초급 코스",
      total: 10,
      orders: lessons.map((l) => l.order),
      lessons,
    };
    const done = deriveCourseView(parseProgress(LEGACY_COMPLETED), input);
    expect(done).toMatchObject({ done: 10, total: 10, complete: true, hasProgress: true });
    const part = deriveCourseView(parseProgress(LEGACY_IN_PROGRESS), input);
    expect(part).toMatchObject({ done: 0, complete: false, hasProgress: true });
    expect(part.resume?.lesson.id).toBe("beginner-03");
    expect(part.resume?.tab).toBe("concept");
    expect(deriveCourseView(parseProgress(LEGACY_EMPTY), input)).toMatchObject({ done: 0, hasProgress: false });
  });
});

describe("미래 탭 값(today·check)과 새 선택 필드", () => {
  it("today·check 탭 값을 tabsSeen과 lastPosition에서 받아들인다", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    const raw = {
      ...LEGACY_IN_PROGRESS,
      lessons: { "beginner-03": legacyLesson("beginner-03", { tabsSeen: ["today", "practice", "check", "quiz"] }) },
      lastPosition: { beginner: { ...LEGACY_IN_PROGRESS.lastPosition.beginner, tab: "check" } },
    };
    const parsed = parseProgress(raw);
    expect(parsed.lessons["beginner-03"]?.tabsSeen).toEqual(["today", "practice", "check", "quiz"]);
    expect(parsed.lastPosition.beginner?.tab).toBe("check");
  });

  it("알 수 없는 탭 값은 그 값만 버리고 진도는 살린다", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    const raw = { ...LEGACY_EMPTY, lessons: { a: legacyLesson("a", { tabsSeen: ["recap", "quiz"] }) } };
    expect(parseProgress(raw).lessons.a?.tabsSeen).toEqual(["quiz"]);
  });

  it("savePoints·check·selfChecks를 읽고 그대로 돌려준다", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    const extra = {
      savePoints: ["after-signup"],
      check: { verified: true, safeToUpload: false, saved: true, at: T },
      selfChecks: { q3: 2 },
    };
    const raw = { ...LEGACY_EMPTY, lessons: { a: legacyLesson("a", extra) } };
    expect(parseProgress(raw).lessons.a).toMatchObject(extra);
  });

  it("새 선택 필드의 모양이 틀리면 그 필드만 버리고 진도는 살린다", async () => {
    const { parseProgress } = await import("@/lib/progress/schema");
    const raw = {
      ...LEGACY_EMPTY,
      lessons: {
        a: legacyLesson("a", {
          completedAt: T,
          savePoints: "after-signup",
          check: { verified: "yes" },
          selfChecks: { q3: "two" },
        }),
      },
    };
    const lesson = parseProgress(raw).lessons.a;
    expect(lesson).toBeDefined();
    expect(lesson?.completedAt).toBe(T);
    expect(lesson).not.toHaveProperty("savePoints");
    expect(lesson).not.toHaveProperty("check");
    expect(lesson).not.toHaveProperty("selfChecks");
  });

  it("new 필드가 든 강을 스토어가 저장·복원해도 새 값이 보존된다", async () => {
    const a = await freshStore();
    a.progressStore.markTabSeen("beginner", { id: "x", slug: "x", title: "x", order: 1 }, "today");
    const withExtra = {
      ...JSON.parse(window.localStorage.getItem(KEY) ?? "{}"),
    } as { lessons: Record<string, Record<string, unknown>> };
    withExtra.lessons.x = { ...withExtra.lessons.x, savePoints: ["p1"], selfChecks: { q3: 1 } };
    window.localStorage.setItem(KEY, JSON.stringify(withExtra));
    const b = await freshStore();
    expect(b.progressStore.getSnapshot().lessons.x).toMatchObject({ tabsSeen: ["today"], savePoints: ["p1"], selfChecks: { q3: 1 } });
  });
});
