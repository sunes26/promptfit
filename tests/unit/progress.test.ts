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
    ["unknown tab", { ...valid, lessons: { l1: { ...valid.lessons.l1, tabsSeen: ["video"] } } }],
    ["non-numeric order", { ...valid, lastPosition: { c: { ...valid.lastPosition.c, order: "1" } } }],
    ["bad bookmark type", { ...valid, bookmarks: [{ ...valid.bookmarks[0], type: "x" }] }],
    ["array for record", { ...valid, badges: [] }],
    ["missing field", { ...valid, waitlist: undefined }],
  ])("rejects %s", async (_label, raw) => {
    const { parseProgress, ProgressParseError } = await import("@/lib/progress/schema");
    expect(() => parseProgress(raw)).toThrow(ProgressParseError);
  });
});
