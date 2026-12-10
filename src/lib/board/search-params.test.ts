import { describe, expect, it } from "vitest";
import { boardListHref, normalizeBoardSearchQuery, parseBoardSearchParams } from "./search-params";

const DEFAULT_QUERY = { category: "all", sort: "latest", page: 1 };

describe("parseBoardSearchParams", () => {
  it("비어 있으면 기본값을 돌려준다", () => {
    expect(parseBoardSearchParams({})).toEqual(DEFAULT_QUERY);
  });
  it("올바른 값은 그대로 받는다", () => {
    expect(parseBoardSearchParams({ category: "question", sort: "popular", page: "2" })).toEqual({
      category: "question",
      sort: "popular",
      page: 2,
    });
  });
  it("잘못된 값은 기본값으로 되돌린다", () => {
    expect(parseBoardSearchParams({ category: "notice", sort: "oldest", page: "abc" })).toEqual(
      DEFAULT_QUERY,
    );
  });
  it("배열과 빈 문자열은 기본값이다", () => {
    expect(parseBoardSearchParams({ category: ["question", "chat"], sort: "", page: ["2"] })).toEqual(
      DEFAULT_QUERY,
    );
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

describe("검색어(q)", () => {
  it("정리한 검색어를 담고, 비면 q 자체가 없다", () => {
    expect(parseBoardSearchParams({ q: "  프롬프트   표\n정리 " })).toEqual({
      ...DEFAULT_QUERY,
      q: "프롬프트 표 정리",
    });
    expect(parseBoardSearchParams({ q: "   " })).toEqual(DEFAULT_QUERY);
    expect(parseBoardSearchParams({ q: ["a", "b"] })).toEqual(DEFAULT_QUERY);
  });
  it("낱말은 5개, 길이는 50자까지 자르고 제어 문자는 공백이 된다", () => {
    expect(normalizeBoardSearchQuery("a b c d e f g")).toBe("a b c d e");
    expect(normalizeBoardSearchQuery("가".repeat(80))).toHaveLength(50);
    expect(normalizeBoardSearchQuery("a\u0000b\u007fc")).toBe("a b c");
    expect(normalizeBoardSearchQuery(undefined)).toBeUndefined();
  });
  it("주소에 q를 맨 앞에 붙이고 인코딩한다", () => {
    expect(boardListHref({ q: "프롬프트 표", category: "tips", page: 2 })).toBe(
      "/board?q=%ED%94%84%EB%A1%AC%ED%94%84%ED%8A%B8+%ED%91%9C&category=tips&page=2",
    );
    expect(boardListHref({ q: "" })).toBe("/board");
  });
});
