import type { BoardComment, BoardPost } from "@/lib/board/schema";

/** 테스트용 글 하나를 만든다(필요한 칸만 덮어쓴다). 데이터 계층과 독립이다. */
export function makePost(overrides: Partial<BoardPost> = {}): BoardPost {
  return {
    id: 7,
    category: "question",
    title: "ChatGPT가 같은 말만 반복해요",
    author: "초보탈출중",
    postedAt: "2026-12-09T09:41",
    views: 1204,
    likes: 8,
    commentCount: 3,
    body: ["첫 문단입니다.", "둘째 문단입니다."],
    comments: [],
    ...overrides,
  };
}

export function makeComment(overrides: Partial<BoardComment> = {}): BoardComment {
  return {
    id: 1,
    author: "김과장",
    isPostAuthor: false,
    postedAt: "2026-12-09T09:58",
    body: ["댓글 본문"],
    likes: 0,
    ...overrides,
  };
}
