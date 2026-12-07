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

  describe("오래된 키 정리", () => {
    function fillWithShortWindowKeys(count: number): void {
      for (let i = 0; i < count; i += 1) rateLimit(`short-${i}`, { limit: 1, windowMs: 1000 });
    }

    it("키마다 자기 창으로 정리해서, 긴 창 키의 기록이 짧은 창 호출 때문에 지워지지 않는다", () => {
      const long = { limit: 2, windowMs: 60_000 };
      rateLimit("long", long);
      rateLimit("long", long);
      vi.advanceTimersByTime(5000);
      // 키가 5000개를 넘은 상태에서 짧은 창으로 호출하면 정리가 돈다.
      fillWithShortWindowKeys(5001);
      expect(rateLimit("long", long).ok).toBe(false);
    });

    it("자기 창이 지난 키는 정리되어 다시 통과한다", () => {
      const short = { limit: 1, windowMs: 1000 };
      rateLimit("s", short);
      vi.advanceTimersByTime(1500);
      fillWithShortWindowKeys(5001);
      expect(rateLimit("s", short).ok).toBe(true);
    });

    it("긴 창 호출이 짧은 창 키의 기록을 더 오래 붙들지 않는다", () => {
      expect(rateLimit("s", { limit: 1, windowMs: 1000 }).ok).toBe(true);
      vi.advanceTimersByTime(1500);
      fillWithShortWindowKeys(5001);
      // 긴 창(1시간)으로 정리가 돌아도 "s"는 자기 창(1초)이 지나 사라진다.
      rateLimit("trigger", { limit: 1, windowMs: 3_600_000 });
      expect(rateLimit("s", { limit: 1, windowMs: 1000 }).ok).toBe(true);
    });
  });
});
