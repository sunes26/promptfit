import { describe, expect, it } from "vitest";
import { BOARD_POSTS } from "../data";
import { PAGE_SIZE } from "../constants";
import {
  SEED_REFERENCE_NOW,
  getAdjacentPosts,
  getCategoryCounts,
  getPopularThisWeek,
  queryBoardPosts,
} from "../query";
import { ANONYMOUS_VIEWER } from "../viewer";
import { createSeedBoardRepository, seedBoardRepository as repo } from "./seed";

describe("seedBoardRepository", () => {
  it("kind가 seed다", () => {
    expect(repo.kind).toBe("seed");
  });

  it("queryPosts는 동기 함수와 같은 결과를 돌려준다", async () => {
    const query = { category: "all", sort: "latest", page: 1 } as const;
    expect(await repo.queryPosts(query)).toEqual(queryBoardPosts(query));
    expect((await repo.queryPosts(query)).posts).toHaveLength(PAGE_SIZE);
  });

  it("getCategoryCounts는 시드 개수를 돌려준다", async () => {
    expect(await repo.getCategoryCounts()).toEqual(getCategoryCounts());
  });

  it("getPost는 공지를 포함해 찾고 없으면 undefined", async () => {
    const notice = BOARD_POSTS.find((p) => p.category === "notice");
    expect((await repo.getPost(notice!.id))?.id).toBe(notice!.id);
    expect(await repo.getPost(999_999)).toBeUndefined();
  });

  it("getAdjacentPosts는 공지 제외 최신순 이웃을 돌려준다", async () => {
    const regular = BOARD_POSTS.find((p) => p.category !== "notice")!;
    expect(await repo.getAdjacentPosts(regular.id)).toEqual(getAdjacentPosts(regular.id));
  });

  it("인기글·답변 기다리는 질문은 limit을 따른다", async () => {
    expect((await repo.getPopularThisWeek(2)).length).toBeLessThanOrEqual(2);
    expect((await repo.getUnansweredQuestions(1)).length).toBeLessThanOrEqual(1);
  });

  it("getPopularThisWeek는 기본으로 시드 기준 시각을 쓰고, now를 주입할 수 있다", async () => {
    expect(await repo.getPopularThisWeek(5)).toEqual(getPopularThisWeek(5, SEED_REFERENCE_NOW));
    expect((await repo.getPopularThisWeek(5)).length).toBeGreaterThan(0);
    const future = createSeedBoardRepository({ now: "2030-01-01T00:00" });
    expect(await future.getPopularThisWeek(5)).toEqual([]);
    expect(future.kind).toBe("seed");
  });

  it("getViewerState는 항상 비로그인 상태", async () => {
    expect(await repo.getViewerState(1)).toBe(ANONYMOUS_VIEWER);
  });
});
