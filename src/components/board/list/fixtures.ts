import type { BoardPost } from "@/lib/board/schema";

/** 컴포넌트 테스트용 BoardPost 픽스처. */
export function makePost(overrides: Partial<BoardPost> = {}): BoardPost {
  return {
    id: 100,
    category: "question",
    title: "테스트 글 제목",
    author: "테스터",
    postedAt: "2026-12-08T09:41",
    views: 1204,
    likes: 8,
    commentCount: 14,
    body: ["본문"],
    comments: [],
    ...overrides,
  };
}
