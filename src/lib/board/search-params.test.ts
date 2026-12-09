import { describe, expect, it } from "vitest";
import { boardListHref, parseBoardSearchParams } from "./search-params";

const DEFAULT_QUERY = { category: "all", sort: "latest", page: 1 };

describe("parseBoardSearchParams", () => {
  it("비어 있으면 기본값을 돌려준다", () => {
    expect(parseBoardSearchParams({})).toEqual(DEFAULT_QUERY);
  });
  it("올바른 값은 그대로 받는다", () => {
    expect(
      parseBoardSearchParams({ category: "question", sort: "popular", page: "2" }),
    ).toEqual({ category: "question", sort: "popular", page: 2 });
  });
  it("잘못된 값은 기본값으로 되돌린다", () => {
    expect(
      parseBoardSearchParams({ category: "notice", sort: "oldest", page: "abc" }),
    ).toEqual(DEFAULT_QUERY);
  });
  it("배열과 빈 문자열은 기본값이다", () => {
    expect(
      parseBoardSearchParams({ category: ["question", "chat"], sort: "", page: ["2"] }),
    ).toEqual(DEFAULT_QUERY);
  });
  it("page는 1 이상의 정수만 허용한다", () => {
    for (const bad of ["0", "-1", "1.5", "2e3", " 2", "", "NaN"]) {
      expect(parseBoardSearchParams({ page: bad }).page).toBe(1);
    }
    expect(parseBoardSearchParams({ page: "07" }).page).toBe(7);
  });
  it("입력 객체를 바꾸지 않는다", () => {
    const raw = Object.freeze({ category: "chat" });
    expect(() => parseBoardSearchParams(raw)).not.toThrow();
  });
});

describe("boardListHref", () => {
  it("기본값이면 쿼리를 모두 생략한다", () => {
    expect(boardListHref({})).toBe("/board");
    expect(boardListHref({ category: "all", sort: "latest", page: 1 })).toBe("/board");
  });
  it("기본값이 아닌 항목만 category, sort, page 순서로 붙인다", () => {
    expect(boardListHref({ category: "question", sort: "popular", page: 2 })).toBe(
      "/board?category=question&sort=popular&page=2",
    );
    expect(boardListHref({ page: 3 })).toBe("/board?page=3");
    expect(boardListHref({ category: "chat", sort: "latest" })).toBe("/board?category=chat");
  });
});

describe("parseBoardSearchParams 비정상 page", () => {
  it("안전 정수를 넘는 아주 큰 값은 1로 되돌린다", () => {
    expect(parseBoardSearchParams({ page: "99999999999999999999" }).page).toBe(1);
  });
  it("큰 정수는 그대로 받고 범위 판단은 저장소·robots가 한다", () => {
    expect(parseBoardSearchParams({ page: "9999" }).page).toBe(9999);
  });
});
