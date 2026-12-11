import { describe, expect, it } from "vitest";
import type { BoardPost } from "./schema";
import { toBoardSearchResponse } from "./site-search";

function post(id: number, over: Partial<BoardPost> = {}): BoardPost {
  return {
    id,
    category: "question",
    title: `회의록 질문 ${id}`,
    author: "새내기",
    postedAt: "2026-12-06T10:00",
    views: 0,
    likes: 0,
    commentCount: 4,
    body: ["세 줄로 해 달라고 해도 **회의록** 요약이 열 줄 넘게 나와요."],
    comments: [],
    ...over,
  };
}

describe("toBoardSearchResponse", () => {
  it("상위 3개만 카드 모양으로 바꾸고 전체 개수는 그대로 둔다", () => {
    const res = toBoardSearchResponse([post(1), post(2), post(3), post(4)], 9, "회의록", "2026-12-11T09:00");
    expect(res.total).toBe(9);
    expect(res.items.map((i) => i.id)).toEqual([1, 2, 3]);
    expect(res.items[0]).toEqual({
      id: 1,
      href: "/board/1",
      category: "질문",
      title: "회의록 질문 1",
      snippet: "세 줄로 해 달라고 해도 회의록 요약이 열 줄 넘게 나와요.",
      author: "새내기",
      commentCount: 4,
      date: "12.06",
    });
  });

  it("오늘 글은 시각으로 보여 준다", () => {
    const res = toBoardSearchResponse(
      [post(1, { postedAt: "2026-12-11T08:30" })],
      1,
      "회의록",
      "2026-12-11T09:00",
    );
    expect(res.items[0].date).toBe("08:30");
  });

  it("공지 분류 이름도 붙인다", () => {
    const res = toBoardSearchResponse([post(1, { category: "notice" })], 1, "회의록", "2026-12-11T09:00");
    expect(res.items[0].category).toBe("공지");
  });

  it("본문 서식 기호는 빼고, 본문에 없으면 앞부분을 쓴다", () => {
    const res = toBoardSearchResponse(
      [post(1, { body: ["**굵은** 첫 줄", "- 목록 하나"] })],
      1,
      "회의록",
      "2026-12-11T09:00",
    );
    expect(res.items[0].snippet).toBe("굵은 첫 줄 목록 하나");
  });
});
