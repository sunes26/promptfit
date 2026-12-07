// @vitest-environment node
import { describe, expect, it } from "vitest";
import { currentWeekKey, parseWeekKey, periodForWeek } from "../../../scripts/news-pipeline/period";

describe("periodForWeek", () => {
  it("2026-W49 는 11-28 00:00 KST ~ 12-04 23:59:59.999 KST", () => {
    const p = periodForWeek("2026-W49");
    expect(p.weekKey).toBe("2026-W49");
    expect(p.start.toISOString()).toBe("2026-11-27T15:00:00.000Z");
    expect(p.end.toISOString()).toBe("2026-12-04T14:59:59.999Z");
  });

  it("연말: 2020 은 53주까지, 2026 은 53주 존재 / 2025 는 52주까지", () => {
    expect(periodForWeek("2020-W53").end.toISOString()).toBe("2021-01-01T14:59:59.999Z");
    expect(() => parseWeekKey("2025-W53")).toThrow();
    expect(parseWeekKey("2026-W53")).toEqual({ year: 2026, week: 53 });
    expect(periodForWeek("2025-W52").end.toISOString()).toBe("2025-12-26T14:59:59.999Z");
  });

  it("2026-W01 은 금 2026-01-02 로 끝나며 시작은 전년도 12월", () => {
    expect(periodForWeek("2026-W01").end.toISOString()).toBe("2026-01-02T14:59:59.999Z");
    expect(periodForWeek("2026-W01").start.toISOString()).toBe("2025-12-26T15:00:00.000Z");
  });

  it("잘못된 키는 명확한 에러", () => {
    for (const bad of ["2026-49", "2026-W5", "2026-W00", "2026-W54", "abc", ""]) {
      expect(() => periodForWeek(bad)).toThrow(/주차|없습니다/);
    }
  });
});

describe("currentWeekKey", () => {
  it("월요일이면 직전 금요일이 속한 주", () => {
    expect(currentWeekKey(new Date("2026-12-07T01:00:00+09:00"))).toBe("2026-W49");
  });
  it("금요일 당일은 아직 끝나지 않았으므로 지난주", () => {
    expect(currentWeekKey(new Date("2026-12-04T23:59:00+09:00"))).toBe("2026-W48");
  });
  it("토요일 00:00 KST 부터는 방금 끝난 주", () => {
    expect(currentWeekKey(new Date("2026-12-05T00:00:00+09:00"))).toBe("2026-W49");
  });
  it("UTC 와 KST 날짜가 다른 시각도 KST 로 판단", () => {
    // UTC 로는 12-04 16:00 = KST 12-05 01:00 (토)
    expect(currentWeekKey(new Date("2026-12-04T16:00:00Z"))).toBe("2026-W49");
  });
  it("연초: 2027-01-04(월) -> 직전 금 2027-01-01 은 2026-W53", () => {
    expect(currentWeekKey(new Date("2027-01-04T10:00:00+09:00"))).toBe("2026-W53");
  });
  it("입력 Date 를 바꾸지 않는다", () => {
    const d = new Date("2026-12-07T00:00:00Z");
    const t = d.getTime();
    currentWeekKey(d);
    expect(d.getTime()).toBe(t);
  });
});
