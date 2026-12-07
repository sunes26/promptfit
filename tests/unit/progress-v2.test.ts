import { describe, expect, it } from "vitest";
import { reduceCheck, reduceSavePoint, reduceTabSeen } from "@/lib/progress/reducers";
import { parseProgress } from "@/lib/progress/schema";
import { EMPTY_PROGRESS } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";

const empty = (): ProgressState => ({ ...EMPTY_PROGRESS, lessons: {}, lastPosition: {} });

describe("reduceSavePoint", () => {
  it("저장 지점을 더하고 같은 값이면 상태를 그대로 돌려준다", () => {
    const a = reduceSavePoint(empty(), "c", "l1", "p1");
    expect(a.lessons.l1.savePoints).toEqual(["p1"]);
    expect(reduceSavePoint(a, "c", "l1", "p1")).toBe(a);
    const b = reduceSavePoint(a, "c", "l1", "p2");
    expect(b.lessons.l1.savePoints).toEqual(["p1", "p2"]);
  });
  it("reached=false면 뺀다(없는 값을 빼도 그대로)", () => {
    const a = reduceSavePoint(reduceSavePoint(empty(), "c", "l1", "p1"), "c", "l1", "p1", false);
    expect(a.lessons.l1.savePoints).toEqual([]);
    expect(reduceSavePoint(a, "c", "l1", "zz", false)).toBe(a);
  });
  it("원본 상태를 바꾸지 않는다", () => {
    const base = empty();
    reduceSavePoint(base, "c", "l1", "p1");
    expect(base.lessons).toEqual({});
  });
});

describe("reduceCheck", () => {
  it("항목을 합쳐 기록하고 at을 채운다", () => {
    const a = reduceCheck(empty(), "c", "l1", { verified: true });
    const b = reduceCheck(a, "c", "l1", { saved: true });
    expect(b.lessons.l1.check).toMatchObject({ verified: true, saved: true });
    expect(typeof b.lessons.l1.check?.at).toBe("string");
  });
  it("바뀐 게 없으면 상태를 그대로 돌려준다", () => {
    const a = reduceCheck(empty(), "c", "l1", { verified: true });
    expect(reduceCheck(a, "c", "l1", { verified: true })).toBe(a);
    expect(reduceCheck(a, "c", "l1", {})).toBe(a);
  });
  it("false로 되돌릴 수 있다", () => {
    const a = reduceCheck(reduceCheck(empty(), "c", "l1", { verified: true }), "c", "l1", { verified: false });
    expect(a.lessons.l1.check?.verified).toBe(false);
  });
});

describe("저장값 왕복(v2 탭·필드)", () => {
  it("today/check 탭, savePoints, check가 저장→읽기에서 살아남는다", () => {
    let s = reduceTabSeen(empty(), "c", { id: "l1", slug: "s", title: "t", order: 1 }, "today");
    s = reduceTabSeen(s, "c", { id: "l1", slug: "s", title: "t", order: 1 }, "check");
    s = reduceSavePoint(s, "c", "l1", "p1");
    s = reduceCheck(s, "c", "l1", { safeToUpload: true });
    const back = parseProgress(JSON.parse(JSON.stringify(s)));
    expect(back.lessons.l1.tabsSeen).toEqual(["today", "check"]);
    expect(back.lessons.l1.savePoints).toEqual(["p1"]);
    expect(back.lessons.l1.check).toMatchObject({ safeToUpload: true });
    expect(back.lastPosition.c.tab).toBe("check");
  });
});
