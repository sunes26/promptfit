import { describe, expect, it } from "vitest";
import { BOARD_POSTS } from "./data";
import { PAGE_SIZE } from "./constants";
import { queryBoardPosts } from "./query";
import { boardPostSchema } from "./schema";

const KEY_PATTERNS = [/sk-[A-Za-z0-9]{8,}/, /AIza[0-9A-Za-z_-]{20,}/, /\d{6}-\d{7}/, /\d{3}-\d{4}-\d{4}/];

describe("게시판 시드 데이터", () => {
  it("코드 공지에만 운영진 배지가 고정으로 켜진다", () => {
    const notices = BOARD_POSTS.filter((p) => p.category === "notice");
    expect(notices.length).toBeGreaterThan(0);
    for (const post of notices) expect(post.isStaff, `id ${post.id}`).toBe(true);
    for (const post of BOARD_POSTS.filter((p) => p.category !== "notice")) {
      expect(post.isStaff, `id ${post.id}`).not.toBe(true);
      for (const comment of post.comments) expect(comment.isStaff).not.toBe(true);
    }
  });

  it("전체가 스키마를 통과한다", () => {
    for (const post of BOARD_POSTS) {
      expect(boardPostSchema.safeParse(post).success, `id ${post.id}`).toBe(true);
    }
  });

  it("40건 이상이고 id가 고유하다", () => {
    expect(BOARD_POSTS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(BOARD_POSTS.map((p) => p.id)).size).toBe(BOARD_POSTS.length);
  });

  it("공지는 id 1~2, 추천 0이다", () => {
    const notices = BOARD_POSTS.filter((p) => p.category === "notice");
    expect(notices.map((p) => p.id).sort()).toEqual([1, 2]);
    expect(notices.every((p) => p.likes === 0)).toBe(true);
  });

  it("댓글 본문이 있는 글은 commentCount가 comments 길이와 같다", () => {
    const withComments = BOARD_POSTS.filter((p) => p.comments.length > 0);
    expect(withComments.length).toBeGreaterThanOrEqual(2);
    for (const post of withComments) {
      expect(post.commentCount, `id ${post.id}`).toBe(post.comments.length);
    }
  });

  it("댓글 id가 글 안에서 고유하고 대댓글 부모가 존재한다", () => {
    for (const post of BOARD_POSTS) {
      const ids = new Set(post.comments.map((c) => c.id));
      expect(ids.size).toBe(post.comments.length);
      for (const c of post.comments) {
        if (c.replyTo !== undefined) {
          expect(ids.has(c.replyTo), `post ${post.id} comment ${c.id}`).toBe(true);
          const parent = post.comments.find((p) => p.id === c.replyTo);
          expect(parent?.replyTo).toBeUndefined();
        }
      }
    }
  });

  it("분류별 최소 개수를 채운다", () => {
    const count = (c: string) => BOARD_POSTS.filter((p) => p.category === c).length;
    expect(count("question")).toBeGreaterThanOrEqual(15);
    expect(count("prompt")).toBeGreaterThanOrEqual(8);
    expect(count("tips")).toBeGreaterThanOrEqual(8);
    expect(count("showcase")).toBeGreaterThanOrEqual(5);
    expect(count("chat")).toBeGreaterThanOrEqual(6);
  });

  it("질문 분류 2페이지가 비어 있지 않다", () => {
    const result = queryBoardPosts({ category: "question", sort: "latest", page: 2 });
    expect(PAGE_SIZE).toBe(13);
    expect(result.page).toBe(2);
    expect(result.posts.length).toBeGreaterThan(0);
  });

  it("최신일수록 id가 크다", () => {
    const regular = BOARD_POSTS.filter((p) => p.category !== "notice");
    const sorted = [...regular].sort((a, b) => a.postedAt.localeCompare(b.postedAt));
    const ids = sorted.map((p) => p.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
  });

  it("프롬프트 블록과 댓글이 있는 풍부한 글이 있다", () => {
    const rich = BOARD_POSTS.find((p) => p.title === "회의록을 액션아이템 표로 뽑는 프롬프트");
    expect(rich?.promptBlock).toBeTruthy();
    expect(rich?.comments).toHaveLength(9);
    const q = BOARD_POSTS.find((p) => p.title === "ChatGPT가 같은 말만 반복해요");
    expect(q?.comments).toHaveLength(14);
    expect(q?.comments.some((c) => c.isPostAuthor && c.replyTo !== undefined)).toBe(true);
  });

  it("실제 키·개인정보 형태의 문자열이 없다", () => {
    const text = JSON.stringify(BOARD_POSTS);
    for (const pattern of KEY_PATTERNS) expect(text).not.toMatch(pattern);
  });

  it("데이터가 동결되어 있다", () => {
    expect(Object.isFrozen(BOARD_POSTS)).toBe(true);
    expect(Object.isFrozen(BOARD_POSTS[0])).toBe(true);
    expect(Object.isFrozen(BOARD_POSTS[0].body)).toBe(true);
  });
});
