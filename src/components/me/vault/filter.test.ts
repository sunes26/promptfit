import { describe, expect, it } from "vitest";
import { makeItem } from "./fixtures";
import { SORT_OPTIONS, filterVault, sourceCounts } from "./filter";

const a = makeItem({ id: "a", title: "나 보고서", body: "주간 보고", sourceType: "custom", sourceRef: null, createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-05T00:00:00Z" });
const b = makeItem({ id: "b", title: "가 사과 메일", body: "정중한 사과", sourceType: "template", createdAt: "2026-12-03T00:00:00Z", updatedAt: "2026-12-03T00:00:00Z" });
const c = makeItem({ id: "c", title: "다 역할", body: "고객 상담 MANAGER", sourceType: "lesson", createdAt: "2026-12-02T00:00:00Z", updatedAt: "2026-12-09T00:00:00Z" });
const ITEMS = [a, b, c];
const base = { query: "", source: "all", sort: "updated" } as const;

describe("sourceCounts", () => {
  it("출처별 개수와 전체를 센다", () => {
    expect(sourceCounts(ITEMS)).toEqual({ all: 3, template: 1, lesson: 1, board: 0, custom: 1 });
  });
});

describe("filterVault", () => {
  it("기본은 최근 수정순이다", () => {
    expect(filterVault(ITEMS, base).map((i) => i.id)).toEqual(["c", "a", "b"]);
  });

  it("저장한 순은 만든 시각 내림차순이다", () => {
    expect(filterVault(ITEMS, { ...base, sort: "created" }).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });

  it("이름순은 가나다순이다", () => {
    expect(filterVault(ITEMS, { ...base, sort: "title" }).map((i) => i.id)).toEqual(["b", "a", "c"]);
  });

  it("출처로 거른다", () => {
    expect(filterVault(ITEMS, { ...base, source: "lesson" }).map((i) => i.id)).toEqual(["c"]);
  });

  it("제목과 본문에서 대소문자 없이 찾는다", () => {
    expect(filterVault(ITEMS, { ...base, query: "사과" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterVault(ITEMS, { ...base, query: " manager " }).map((i) => i.id)).toEqual(["c"]);
    expect(filterVault(ITEMS, { ...base, query: "없는말" })).toEqual([]);
  });

  it("원본 배열을 바꾸지 않는다", () => {
    const copy = [...ITEMS];
    filterVault(ITEMS, { ...base, sort: "title" });
    expect(ITEMS).toEqual(copy);
  });
});

describe("SORT_OPTIONS", () => {
  it("라벨이 정해진 세 가지다", () => {
    expect(SORT_OPTIONS.map((o) => o.label)).toEqual(["최근 수정순", "저장한 순", "이름순"]);
  });
});
