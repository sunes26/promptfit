import { describe, expect, it } from "vitest";
import { boardListCanonicalPath } from "./list-canonical";

describe("boardListCanonicalPath", () => {
  it("기본 조건과 1페이지는 /board", () => {
    expect(boardListCanonicalPath({ category: "all", sort: "latest", page: 1 })).toBe("/board");
  });

  it("page가 2 이상이면 자기 자신(?page=N)", () => {
    expect(boardListCanonicalPath({ category: "all", sort: "latest", page: 2 })).toBe("/board?page=2");
  });

  it("분류 탭은 자기 canonical을 갖는다", () => {
    expect(boardListCanonicalPath({ category: "question", sort: "latest", page: 1 })).toBe(
      "/board?category=question",
    );
    expect(boardListCanonicalPath({ category: "tips", sort: "latest", page: 3 })).toBe(
      "/board?category=tips&page=3",
    );
  });

  it("정렬은 canonical에서 뺀다(중복 콘텐츠 방지)", () => {
    expect(boardListCanonicalPath({ category: "all", sort: "popular", page: 1 })).toBe("/board");
    expect(boardListCanonicalPath({ category: "chat", sort: "comments", page: 2 })).toBe(
      "/board?category=chat&page=2",
    );
  });

  it("범위를 벗어난 page도 요청한 값 그대로 자기 참조를 유지한다", () => {
    expect(boardListCanonicalPath({ category: "all", sort: "latest", page: 99 })).toBe("/board?page=99");
  });
});
