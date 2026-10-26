import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => {
    resetRateLimit();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("한도 안에서는 통과한다", () => {
    for (let i = 0; i < 3; i += 1) expect(rateLimit("a", { limit: 3, windowMs: 1000 }).ok).toBe(true);
  });

  it("한도를 넘으면 막고 남은 초를 알려 준다", () => {
    for (let i = 0; i < 3; i += 1) rateLimit("a", { limit: 3, windowMs: 10_000 });
    const r = rateLimit("a", { limit: 3, windowMs: 10_000 });
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBe(10);
  });

  it("창이 지나면 다시 통과한다", () => {
    for (let i = 0; i < 3; i += 1) rateLimit("a", { limit: 3, windowMs: 1000 });
    vi.advanceTimersByTime(1001);
    expect(rateLimit("a", { limit: 3, windowMs: 1000 }).ok).toBe(true);
  });

  it("키마다 따로 센다", () => {
    rateLimit("a", { limit: 1, windowMs: 1000 });
    expect(rateLimit("b", { limit: 1, windowMs: 1000 }).ok).toBe(true);
  });
});
