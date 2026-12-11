import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveClient: vi.fn(),
  limit: vi.fn(),
  queryPosts: vi.fn(),
  log: vi.fn(),
}));

vi.mock("@/lib/board/action-context", () => ({ resolveAnonymousClient: mocks.resolveClient }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.limit }));
vi.mock("@/lib/board/repository/log", () => ({ logBoardRepositoryError: mocks.log }));
vi.mock("@/lib/board/repository/supabase", () => ({
  createSupabaseBoardRepository: () => ({ queryPosts: mocks.queryPosts }),
}));

import { GET } from "./route";

const ORIGIN = "https://promptfit.test";

function call(query: string | null, headers: Record<string, string> = {}) {
  const url =
    query === null
      ? `${ORIGIN}/api/search/board`
      : `${ORIGIN}/api/search/board?q=${encodeURIComponent(query)}`;
  return GET(new NextRequest(url, { headers }));
}

function post(id: number) {
  return {
    id,
    category: "prompt",
    title: `회의록 ${id}`,
    author: "김과장",
    postedAt: "2026-12-08T10:00",
    views: 0,
    likes: 0,
    commentCount: 9,
    body: ["회의록 정리"],
    comments: [],
  };
}

beforeEach(() => {
  mocks.resolveClient.mockReset().mockResolvedValue({});
  mocks.limit.mockReset().mockResolvedValue({ ok: true, retryAfter: 0 });
  mocks.queryPosts.mockReset().mockResolvedValue({
    notices: [],
    posts: [post(1), post(2), post(3), post(4)],
    total: 4,
    page: 1,
    pageCount: 1,
    hasMore: false,
  });
  mocks.log.mockReset();
});

describe("GET /api/search/board", () => {
  it("최신순 첫 페이지에서 상위 3개와 전체 개수를 준다(저장하지 않음)", async () => {
    const res = await call("회의록");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = await res.json();
    expect(body.total).toBe(4);
    expect(body.items).toHaveLength(3);
    expect(body.items[0]).toMatchObject({
      id: 1,
      href: "/board/1",
      category: "프롬프트 공유",
      author: "김과장",
    });
    expect(mocks.queryPosts).toHaveBeenCalledWith({ category: "all", sort: "latest", page: 1, q: "회의록" });
  });

  it("검색어는 서버에서 다시 정리한다(공백·낱말 5개·50자)", async () => {
    await call("  a   b c d e f g  ");
    expect(mocks.queryPosts.mock.calls[0][0].q).toBe("a b c d e");
    await call("가".repeat(80));
    expect(mocks.queryPosts.mock.calls[1][0].q).toHaveLength(50);
  });

  it("검색어가 없거나 비면 400이고 DB를 부르지 않는다", async () => {
    for (const q of [null, "", "   ", "\u0000\u0001"]) {
      expect((await call(q)).status).toBe(400);
    }
    expect(mocks.queryPosts).not.toHaveBeenCalled();
    expect(mocks.limit).not.toHaveBeenCalled();
  });

  it("요청 한도를 넘으면 429와 Retry-After, DB는 부르지 않는다", async () => {
    mocks.limit.mockResolvedValue({ ok: false, retryAfter: 17 });
    const res = await call("회의록");
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("17");
    expect(mocks.queryPosts).not.toHaveBeenCalled();
  });

  it("한도 키는 IP 원문이 아닌 해시이고 사이트 검색 전용이다", async () => {
    await call("회의록", { "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
    const [key, opts] = mocks.limit.mock.calls[0];
    expect(key).toMatch(/^site-search-board:[0-9a-f]{64}$/);
    expect(key).not.toContain("203.0.113.9");
    expect(opts).toEqual({ limit: 40, windowMs: 60_000 });
  });

  it("Supabase 설정이 없으면 503(시드 글을 보여 주지 않는다)", async () => {
    mocks.resolveClient.mockResolvedValue(null);
    const res = await call("회의록");
    expect(res.status).toBe(503);
    expect(mocks.queryPosts).not.toHaveBeenCalled();
  });

  it("조회가 실패하면 503이고 서버 로그에만 남긴다", async () => {
    mocks.queryPosts.mockRejectedValue(new Error("db down"));
    const res = await call("회의록");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
    expect(mocks.log).toHaveBeenCalledWith("siteSearch", expect.any(Error));
  });
});
