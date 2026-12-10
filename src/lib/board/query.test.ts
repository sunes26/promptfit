import { describe, expect, it } from "vitest";
import { BOARD_POSTS } from "./data";
import { PAGE_SIZE } from "./constants";
import {
  SEED_REFERENCE_NOW,
  getAdjacentPosts,
  getBoardPost,
  getCategoryCounts,
  getPopularThisWeek,
  getUnansweredQuestions,
  matchesBoardSearch,
  queryBoardPosts,
} from "./query";

const REGULAR = BOARD_POSTS.filter((p) => p.category !== "notice");

describe("queryBoardPosts", () => {
  it("공지는 오래된 것부터 고정 순서로 나온다(12.01 → 12.05)", () => {
    const r = queryBoardPosts({ category: "all", sort: "popular", page: 1 });
    expect(r.notices.map((n) => n.postedAt.slice(5, 10))).toEqual(["12-01", "12-05"]);
  });

  it("전체 1페이지에는 공지가 담기고 total은 공지를 제외한다", () => {
    const r = queryBoardPosts({ category: "all", sort: "latest", page: 1 });
    expect(r.notices).toHaveLength(2);
    expect(r.total).toBe(REGULAR.length);
    expect(r.posts).toHaveLength(PAGE_SIZE);
    expect(r.pageCount).toBe(Math.ceil(REGULAR.length / PAGE_SIZE));
    expect(r.hasMore).toBe(true);
    expect(r.posts.every((p) => p.category !== "notice")).toBe(true);
  });

  it("2페이지나 분류 필터에서는 공지가 없다", () => {
    expect(queryBoardPosts({ category: "all", sort: "latest", page: 2 }).notices).toEqual([]);
    expect(queryBoardPosts({ category: "question", sort: "latest", page: 1 }).notices).toEqual([]);
  });

  it("latest는 postedAt 내림차순이다", () => {
    const { posts } = queryBoardPosts({ category: "all", sort: "latest", page: 1 });
    expect(posts[0].title).toBe("Gemini가 올린 이미지를 무시할 때");
    for (let i = 1; i < posts.length; i += 1) {
      expect(posts[i - 1].postedAt >= posts[i].postedAt).toBe(true);
    }
  });

  it("popular는 likes 내림차순, comments는 commentCount 내림차순이다", () => {
    const pop = queryBoardPosts({ category: "all", sort: "popular", page: 1 }).posts;
    for (let i = 1; i < pop.length; i += 1) expect(pop[i - 1].likes >= pop[i].likes).toBe(true);
    const com = queryBoardPosts({ category: "all", sort: "comments", page: 1 }).posts;
    for (let i = 1; i < com.length; i += 1) {
      expect(com[i - 1].commentCount >= com[i].commentCount).toBe(true);
    }
    expect(pop[0].id).not.toBe(com[0].id);
  });

  it("분류마다 popular와 comments 순서가 다르다", () => {
    for (const category of ["question", "prompt", "tips", "showcase", "chat"] as const) {
      const pop = queryBoardPosts({ category, sort: "popular", page: 1 }).posts.map((p) => p.id);
      const com = queryBoardPosts({ category, sort: "comments", page: 1 }).posts.map((p) => p.id);
      expect(pop, category).not.toEqual(com);
    }
  });

  it("범위를 넘는 page는 마지막 페이지로 보정한다", () => {
    const r = queryBoardPosts({ category: "question", sort: "latest", page: 99 });
    expect(r.page).toBe(r.pageCount);
    expect(r.hasMore).toBe(false);
    expect(r.posts.length).toBeGreaterThan(0);
  });

  it("페이지를 이어 붙이면 중복 없이 전체가 된다", () => {
    const first = queryBoardPosts({ category: "all", sort: "latest", page: 1 });
    const ids: number[] = [];
    for (let p = 1; p <= first.pageCount; p += 1) {
      ids.push(...queryBoardPosts({ category: "all", sort: "latest", page: p }).posts.map((x) => x.id));
    }
    expect(new Set(ids).size).toBe(REGULAR.length);
  });
});

describe("getCategoryCounts", () => {
  it("공지를 제외한 개수를 센다", () => {
    const counts = getCategoryCounts();
    expect(counts.all).toBe(REGULAR.length);
    expect(counts.question + counts.prompt + counts.tips + counts.showcase + counts.chat).toBe(counts.all);
    expect(counts.question).toBe(REGULAR.filter((p) => p.category === "question").length);
  });
});

describe("getBoardPost", () => {
  it("공지를 포함해 id로 찾는다", () => {
    expect(getBoardPost(1)?.category).toBe("notice");
    expect(getBoardPost(45)?.title).toBe("ChatGPT가 같은 말만 반복해요");
    expect(getBoardPost(99999)).toBeUndefined();
  });
});

describe("getAdjacentPosts", () => {
  it("prev는 더 최신 글, next는 더 오래된 글이다", () => {
    const { prev, next } = getAdjacentPosts(45);
    expect(prev?.title).toBe("Gemini가 올린 이미지를 무시할 때");
    expect(next?.title).toBe("회의록을 액션아이템 표로 뽑는 프롬프트");
  });
  it("양 끝에서는 한쪽이 없다", () => {
    const newest = queryBoardPosts({ category: "all", sort: "latest", page: 1 }).posts[0];
    expect(getAdjacentPosts(newest.id).prev).toBeUndefined();
    const oldest = [...REGULAR].sort((a, b) => a.postedAt.localeCompare(b.postedAt))[0];
    expect(getAdjacentPosts(oldest.id).next).toBeUndefined();
  });
  it("공지와 없는 id는 빈 객체다", () => {
    expect(getAdjacentPosts(1)).toEqual({});
    expect(getAdjacentPosts(99999)).toEqual({});
  });
});

describe("getPopularThisWeek", () => {
  it("최근 7일 글만 조회수 순으로 담는다", () => {
    const list = getPopularThisWeek();
    expect(list).toHaveLength(5);
    for (let i = 1; i < list.length; i += 1) expect(list[i - 1].views >= list[i].views).toBe(true);
    expect(list.every((p) => p.postedAt >= "2026-12-02T12:00")).toBe(true);
    expect(list[0].title).toBe("파일 올릴 때 요약해줘 대신 이렇게 써 보세요");
  });
  it("상위 3건은 Figma 사이드와 같다", () => {
    expect(
      getPopularThisWeek()
        .slice(0, 3)
        .map((p) => p.views),
    ).toEqual([2311, 2087, 1688]);
  });
  it("기본 기준 시각은 시드 기준 시각이다", () => {
    expect(SEED_REFERENCE_NOW).toBe("2026-12-09T12:00");
    expect(getPopularThisWeek(5, SEED_REFERENCE_NOW)).toEqual(getPopularThisWeek(5));
  });
  it("기준 시각(now)을 주입하면 그 시각의 최근 7일만 본다", () => {
    expect(getPopularThisWeek(5, "2030-01-01T00:00")).toEqual([]);
    const list = getPopularThisWeek(50, "2026-12-05T12:00");
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((p) => p.postedAt >= "2026-11-28T12:00")).toBe(true);
  });
  it("기준 시각보다 미래인 글은 넣지 않는다", () => {
    const now = "2026-12-05T12:00";
    expect(getPopularThisWeek(50, now).every((p) => p.postedAt <= now)).toBe(true);
  });
  it("limit를 따른다", () => {
    expect(getPopularThisWeek(2)).toHaveLength(2);
  });
});

describe("getUnansweredQuestions", () => {
  it("미해결이고 댓글 3개 이하인 질문을 최신순으로 돌려준다", () => {
    expect(getUnansweredQuestions().map((p) => p.title)).toEqual([
      "Gemini가 올린 이미지를 무시할 때",
      "MCP 서버는 따로 설치해야 하나요?",
      "Claude 프로젝트 기능은 유료만 되나요?",
    ]);
  });
  it("limit를 따른다", () => {
    expect(getUnansweredQuestions(1)).toHaveLength(1);
  });
});

describe("queryBoardPosts 검색", () => {
  const search = (q: string, over: Partial<Parameters<typeof queryBoardPosts>[0]> = {}) =>
    queryBoardPosts({ category: "all", sort: "latest", page: 1, q, ...over });

  it("제목·본문에 낱말이 모두 든 글만, 공지는 고정하지 않고 결과에 섞는다", () => {
    const result = search("프롬프트 챌린지");
    expect(result.notices).toEqual([]);
    expect(result.posts.length).toBeGreaterThan(0);
    for (const post of result.posts) expect(matchesBoardSearch(post, "프롬프트 챌린지")).toBe(true);
    expect(result.posts.some((p) => p.category === "notice")).toBe(true);
    expect(result.total).toBe(BOARD_POSTS.filter((p) => matchesBoardSearch(p, "프롬프트 챌린지")).length);
  });

  it("조사가 붙은 한국어도 부분 일치로 찾고 대소문자를 가리지 않는다", () => {
    const post = BOARD_POSTS.find((p) => p.title.includes("ChatGPT"))!;
    expect(matchesBoardSearch(post, "chatgpt")).toBe(true);
    expect(matchesBoardSearch({ ...post, title: "프롬프트를 고쳤어요", body: ["x"] }, "프롬프트")).toBe(true);
  });

  it("없는 낱말이면 빈 결과, 분류를 고르면 그 분류만", () => {
    expect(search("존재하지않는낱말xyz")).toMatchObject({ total: 0, posts: [], pageCount: 1 });
    const tips = search("프롬프트", { category: "tips" });
    for (const post of tips.posts) expect(post.category).toBe("tips");
  });
});
