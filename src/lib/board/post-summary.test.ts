import { describe, expect, it } from "vitest";
import { boardPostDescription, boardPostText } from "./post-summary";
import type { BoardPost } from "./schema";

function post(over: Partial<BoardPost> = {}): BoardPost {
  return {
    id: 7,
    category: "question",
    title: "프롬프트가 자꾸 길어져요",
    author: "하늘",
    postedAt: "2026-12-09T09:41",
    views: 10,
    likes: 2,
    commentCount: 1,
    body: ["첫 문단입니다.", "둘째 문단입니다."],
    comments: [],
    ...over,
  };
}

describe("boardPostDescription", () => {
  it("본문 첫 문단을 쓴다", () => {
    expect(boardPostDescription(post())).toBe("첫 문단입니다.");
  });
  it("공백을 한 칸으로 줄인다", () => {
    expect(boardPostDescription(post({ body: ["a \n  b"] }))).toBe("a b");
  });
  it("길면 120자 이내로 줄이고 …를 붙인다", () => {
    const d = boardPostDescription(post({ body: ["가".repeat(300)] }));
    expect(d.length).toBe(120);
    expect(d.endsWith("…")).toBe(true);
  });
  it("첫 문단이 비어 있으면 다음 문단을 쓴다", () => {
    expect(boardPostDescription(post({ body: ["  ", "둘째"] }))).toBe("둘째");
  });
  it("본문이 모두 비어 있으면 분류 라벨과 제목으로 대신한다", () => {
    expect(boardPostDescription(post({ body: ["", " "] }))).toBe("질문 · 프롬프트가 자꾸 길어져요");
  });
  it("프롬프트 블록만 있어도 빈 문자열은 되지 않는다", () => {
    expect(boardPostDescription(post({ body: [""], promptBlock: "x" })).length).toBeGreaterThan(0);
  });
});

describe("boardPostText", () => {
  it("문단을 공백으로 이어 최대 길이까지 자른다", () => {
    expect(boardPostText(post(), 500)).toBe("첫 문단입니다. 둘째 문단입니다.");
    expect(boardPostText(post({ body: ["가".repeat(600)] }), 500).length).toBe(500);
  });
  it("비어 있으면 빈 문자열", () => {
    expect(boardPostText(post({ body: [""] }), 500)).toBe("");
  });
});

describe("서식 기호", () => {
  it("설명과 구조화 데이터 글에는 서식 기호가 없다", () => {
    const target = post({ body: ["**굵게** [문서](https://a.com)", "```", "- 항목", "```"] });
    expect(boardPostDescription(target)).toBe("굵게 문서");
    expect(boardPostText(target, 100)).toBe("굵게 문서 항목");
  });
});
