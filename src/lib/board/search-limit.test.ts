import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: vi.fn(async () => ({ ok: true, retryAfter: 0 })) }));

import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit";
import { BOARD_SEARCH_LIMIT, boardSearchLimitKey, checkBoardSearchLimit } from "./search-limit";

describe("게시판 검색 요청 한도", () => {
  it("첫 번째 전달 IP를 해시한 키를 쓰고 원문 IP는 남기지 않는다", () => {
    const key = boardSearchLimitKey("203.0.113.7, 10.0.0.1", null);
    expect(key).toMatch(/^board-search:[0-9a-f]{64}$/);
    expect(key).not.toContain("203.0.113.7");
    expect(boardSearchLimitKey("203.0.113.7", null)).toBe(key);
    expect(boardSearchLimitKey(null, "198.51.100.2")).not.toBe(key);
  });

  it("요청 헤더로 rateLimit을 기다려(await) 결과를 돌려준다", async () => {
    vi.mocked(headers).mockResolvedValue(new Headers({ "x-forwarded-for": "203.0.113.7" }) as never);
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, retryAfter: 12 });
    await expect(checkBoardSearchLimit()).resolves.toEqual({ ok: false, retryAfter: 12 });
    expect(rateLimit).toHaveBeenCalledWith(boardSearchLimitKey("203.0.113.7", null), BOARD_SEARCH_LIMIT);
  });
});
