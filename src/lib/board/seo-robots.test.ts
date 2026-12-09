import { afterEach, describe, expect, it, vi } from "vitest";
import { BOARD_MIN_INDEXABLE_POSTS, boardListRobots, boardPostRobots } from "./seo-robots";

const VALID_URL = "https://abcdefghij.supabase.co";
const VALID_KEY = "sb_publishable_0123456789abcdef";

function seedMode() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
}
function realMode() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", VALID_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", VALID_KEY);
}

const ENOUGH = BOARD_MIN_INDEXABLE_POSTS;
const healthy = { totalPosts: ENOUGH, filteredTotal: ENOUGH, page: 1, pageCount: 1 };

describe("boardPostRobots", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("Supabase 환경 변수가 없으면(시드 모드) 색인하지도 따라가지도 않는다", () => {
    seedMode();
    expect(boardPostRobots()).toEqual({ index: false, follow: false });
  });

  it("Supabase에 연결돼 있으면 기본값(색인 허용)을 쓴다", () => {
    realMode();
    expect(boardPostRobots()).toBeUndefined();
  });
});

describe("boardListRobots", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("시드 모드는 글 수와 상관없이 noindex,nofollow", () => {
    seedMode();
    expect(boardListRobots(healthy)).toEqual({ index: false, follow: false });
  });

  it("임계값은 3~5 사이의 양의 정수다", () => {
    expect(Number.isInteger(BOARD_MIN_INDEXABLE_POSTS)).toBe(true);
    expect(BOARD_MIN_INDEXABLE_POSTS).toBeGreaterThanOrEqual(3);
    expect(BOARD_MIN_INDEXABLE_POSTS).toBeLessThanOrEqual(5);
  });

  it("실모드에서 전체 공개 글이 임계값 이상이면 색인을 허용한다", () => {
    realMode();
    expect(boardListRobots(healthy)).toBeUndefined();
  });

  it("실모드에서 전체 공개 글이 임계값 미만이면 noindex,follow", () => {
    realMode();
    expect(
      boardListRobots({ ...healthy, totalPosts: ENOUGH - 1, filteredTotal: ENOUGH - 1 }),
    ).toEqual({ index: false, follow: true });
    expect(boardListRobots({ ...healthy, totalPosts: 0, filteredTotal: 0 })).toEqual({
      index: false,
      follow: true,
    });
  });

  it("분류 필터 결과가 0건이면 noindex,follow", () => {
    realMode();
    expect(boardListRobots({ ...healthy, totalPosts: 50, filteredTotal: 0 })).toEqual({
      index: false,
      follow: true,
    });
  });

  it("범위를 벗어난 page는 noindex,follow", () => {
    realMode();
    expect(boardListRobots({ ...healthy, totalPosts: 50, filteredTotal: 50, page: 4, pageCount: 3 })).toEqual({
      index: false,
      follow: true,
    });
  });

  it("마지막 page는 색인을 허용한다", () => {
    realMode();
    expect(
      boardListRobots({ ...healthy, totalPosts: 50, filteredTotal: 50, page: 3, pageCount: 3 }),
    ).toBeUndefined();
  });

  it("분류 결과가 임계값보다 적어도 전체 글이 충분하면 색인을 허용한다(0건만 제외)", () => {
    realMode();
    expect(boardListRobots({ ...healthy, totalPosts: 50, filteredTotal: 1 })).toBeUndefined();
  });
});
