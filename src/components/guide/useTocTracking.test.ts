import { describe, expect, it } from "vitest";
import { pickActiveId, readingPercent } from "./useTocTracking";

describe("pickActiveId", () => {
  const tops = [
    { id: "a", top: -400 },
    { id: "b", top: 100 },
    { id: "c", top: 600 },
  ];

  it("선을 지난 마지막 머리글을 고른다", () => {
    expect(pickActiveId(tops, 140)).toBe("b");
  });

  it("첫 머리글 전이면 undefined", () => {
    expect(pickActiveId([{ id: "a", top: 300 }], 140)).toBeUndefined();
  });

  it("모두 지났으면 마지막", () => {
    expect(pickActiveId([{ id: "a", top: -9 }, { id: "z", top: -2 }], 140)).toBe("z");
  });

  it("빈 목록", () => {
    expect(pickActiveId([])).toBeUndefined();
  });

  it("페이지 끝이면 화면 안의 마지막 머리글을 고른다(짧은 마지막 절)", () => {
    const end = [
      { id: "a", top: -400 },
      { id: "b", top: 120 },
      { id: "c", top: 500 },
      { id: "d", top: 900 },
    ];
    expect(pickActiveId(end, 140, { atBottom: true, viewport: 800 })).toBe("c");
    expect(pickActiveId(end, 140, { atBottom: false, viewport: 800 })).toBe("b");
  });
});

describe("readingPercent", () => {
  it("글 맨 위는 0, 끝까지 내리면 100", () => {
    expect(readingPercent(0, 3000, 800)).toBe(0);
    expect(readingPercent(-2200, 3000, 800)).toBe(100);
  });

  it("중간은 비율대로", () => {
    expect(readingPercent(-1100, 3000, 800)).toBe(50);
  });

  it("범위를 넘으면 자른다", () => {
    expect(readingPercent(500, 3000, 800)).toBe(0);
    expect(readingPercent(-9000, 3000, 800)).toBe(100);
  });

  it("글이 화면보다 짧으면 전부 보이는지로 판단", () => {
    expect(readingPercent(100, 400, 800)).toBe(100);
    expect(readingPercent(700, 400, 800)).toBe(0);
  });
});
