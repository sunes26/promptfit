import { beforeEach, describe, expect, it, vi } from "vitest";
import { reduceSelfCheck } from "@/lib/progress/reducers";
import { parseProgress } from "@/lib/progress/schema";
import type { ProgressState } from "@/lib/progress/types";

const EMPTY: ProgressState = { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] };

beforeEach(() => window.localStorage.clear());

describe("reduceSelfCheck", () => {
  it("문항별 체크 수를 기록하고 원본은 바꾸지 않는다", () => {
    const a = reduceSelfCheck(EMPTY, "c1", "l1", "q3", 2);
    expect(a.lessons.l1?.selfChecks).toEqual({ q3: 2 });
    expect(EMPTY.lessons).toEqual({});
    const b = reduceSelfCheck(a, "c1", "l1", "q4", 1);
    expect(b.lessons.l1?.selfChecks).toEqual({ q3: 2, q4: 1 });
    expect(a.lessons.l1?.selfChecks).toEqual({ q3: 2 });
  });

  it("같은 값이면 상태를 그대로 돌려준다", () => {
    const a = reduceSelfCheck(EMPTY, "c1", "l1", "q3", 2);
    expect(reduceSelfCheck(a, "c1", "l1", "q3", 2)).toBe(a);
  });

  it("0 이상의 정수로 다듬는다", () => {
    expect(reduceSelfCheck(EMPTY, "c1", "l1", "q", -3).lessons.l1?.selfChecks).toEqual({ q: 0 });
    expect(reduceSelfCheck(EMPTY, "c1", "l1", "q", 1.9).lessons.l1?.selfChecks).toEqual({ q: 1 });
    expect(reduceSelfCheck(EMPTY, "c1", "l1", "q", Number.NaN).lessons.l1?.selfChecks).toEqual({ q: 0 });
  });

  it("통과·완료 상태는 건드리지 않는다", () => {
    const s = reduceSelfCheck(EMPTY, "c1", "l1", "q3", 3);
    expect(s.lessons.l1?.quizPassedAt).toBeUndefined();
    expect(s.lessons.l1?.completedAt).toBeUndefined();
  });

  it("저장소를 거쳐도 남는다", async () => {
    vi.resetModules();
    const a = await import("@/lib/progress/store");
    a.progressStore.saveSelfCheck("c1", "l1", "q3", 2);
    vi.resetModules();
    const b = await import("@/lib/progress/store");
    expect(b.progressStore.getSnapshot().lessons.l1?.selfChecks).toEqual({ q3: 2 });
    expect(parseProgress(JSON.parse(window.localStorage.getItem("promptfit:progress:v1")!)).lessons.l1?.selfChecks).toEqual({ q3: 2 });
  });
});
