import { describe, expect, it } from "vitest";
import { excerpt, toMyComment, toMyPost } from "./activity";

describe("excerpt", () => {
  it("줄바꿈과 연속 공백을 한 칸으로 접는다", () => {
    expect(excerpt("첫 줄\n\n  둘째   줄")).toBe("첫 줄 둘째 줄");
  });

  it("길면 줄임표를 붙이고, 이모지를 반으로 자르지 않는다", () => {
    expect(excerpt("가".repeat(10), 5)).toBe("가가가가가…");
    expect(excerpt("😀".repeat(6), 3)).toBe("😀😀😀…");
    expect(excerpt("짧아요", 5)).toBe("짧아요");
  });
});

describe("toMyPost", () => {
  it("게시판 주소와 분류 이름, 한국 날짜로 바꾼다", () => {
    expect(
      toMyPost({
        id: 7,
        title: "역할 주기 질문",
        category: "question",
        created_at: "2026-12-08T15:30:00Z",
        likes_count: 3,
        comment_count: 5,
      }),
    ).toEqual({
      id: 7,
      href: "/board/7",
      title: "역할 주기 질문",
      categoryLabel: "질문",
      date: "2026.12.09",
      likes: 3,
      comments: 5,
    });
  });
});

describe("toMyComment", () => {
  const base = { id: 1, body: "도움이 됐어요", post_id: 9, created_at: "2026-12-01T00:00:00Z" };

  it("조인 결과가 객체여도 배열이어도 글 제목을 읽는다", () => {
    expect(toMyComment({ ...base, board_posts: { title: "A" } }).postTitle).toBe("A");
    expect(toMyComment({ ...base, board_posts: [{ title: "B" }] }).postTitle).toBe("B");
  });

  it("글을 찾을 수 없으면 제목은 null, 링크는 글 주소", () => {
    const c = toMyComment({ ...base, board_posts: null });
    expect(c.postTitle).toBeNull();
    expect(c.href).toBe("/board/9");
    expect(c.date).toBe("2026.12.01");
  });
});
