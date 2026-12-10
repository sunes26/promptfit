import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  admin: vi.fn(),
  rpc: vi.fn(),
  report: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: mocks.admin }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.report }));

import { REPORT_INTERVAL_MS, rateLimit, resetRateLimit } from "./rate-limit";

/** supabase-js rpc 빌더 흉내: rpc(...).abortSignal(...)이 결과 Promise를 돌려준다. */
function rpcReturning(result: { data: unknown; error: unknown }) {
  mocks.rpc.mockImplementation(() => ({ abortSignal: () => Promise.resolve(result) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  resetRateLimit();
  mocks.admin.mockReturnValue({ rpc: mocks.rpc });
});

describe("rateLimit (shared store)", () => {
  it("calls rate_limit_hit with key, limit and window seconds (rounded up)", async () => {
    rpcReturning({ data: [{ ok: true, retry_after: 0 }], error: null });
    const res = await rateLimit("reset:ip:abc", { limit: 5, windowMs: 10 * 60 * 1000 + 1 });
    expect(res).toEqual({ ok: true, retryAfter: 0 });
    expect(mocks.rpc).toHaveBeenCalledWith("rate_limit_hit", {
      p_key: "reset:ip:abc",
      p_limit: 5,
      p_window_seconds: 601,
    });
  });

  it("returns the store's block decision and retry-after", async () => {
    rpcReturning({ data: [{ ok: false, retry_after: 42 }], error: null });
    expect(await rateLimit("k", { limit: 1, windowMs: 60_000 })).toEqual({ ok: false, retryAfter: 42 });
  });

  it("accepts a single-row object as data too", async () => {
    rpcReturning({ data: { ok: false, retry_after: 7 }, error: null });
    expect(await rateLimit("k", { limit: 1, windowMs: 60_000 })).toEqual({ ok: false, retryAfter: 7 });
  });

  it("never reports less than 1 second when blocked", async () => {
    rpcReturning({ data: [{ ok: false, retry_after: 0 }], error: null });
    expect((await rateLimit("k", { limit: 1, windowMs: 60_000 })).retryAfter).toBe(1);
  });
});

describe("rateLimit (fallback to instance memory)", () => {
  it("uses memory when no admin client is configured", async () => {
    mocks.admin.mockReturnValue(null);
    const opts = { limit: 2, windowMs: 60_000 };
    expect((await rateLimit("m", opts)).ok).toBe(true);
    expect((await rateLimit("m", opts)).ok).toBe(true);
    const third = await rateLimit("m", opts);
    expect(third.ok).toBe(false);
    expect(third.retryAfter).toBeGreaterThan(0);
    expect(mocks.report).not.toHaveBeenCalled();
  });

  it("falls back to memory and reports when the RPC fails", async () => {
    rpcReturning({ data: null, error: { message: "boom" } });
    const opts = { limit: 1, windowMs: 60_000 };
    expect((await rateLimit("f", opts)).ok).toBe(true);
    expect((await rateLimit("f", opts)).ok).toBe(false);
    expect(mocks.report).toHaveBeenCalled();
  });

  it("falls back when the RPC throws (e.g. timeout)", async () => {
    mocks.rpc.mockImplementation(() => ({ abortSignal: () => Promise.reject(new Error("aborted")) }));
    expect((await rateLimit("t", { limit: 1, windowMs: 60_000 })).ok).toBe(true);
    expect(mocks.report).toHaveBeenCalled();
  });

  it("falls back when the RPC returns an unexpected shape", async () => {
    rpcReturning({ data: [{ nope: 1 }], error: null });
    expect((await rateLimit("s", { limit: 1, windowMs: 60_000 })).ok).toBe(true);
    expect(mocks.report).toHaveBeenCalled();
  });

  it("memory windows are per key", async () => {
    mocks.admin.mockReturnValue(null);
    const opts = { limit: 1, windowMs: 60_000 };
    expect((await rateLimit("a", opts)).ok).toBe(true);
    expect((await rateLimit("b", opts)).ok).toBe(true);
    expect((await rateLimit("a", opts)).ok).toBe(false);
  });

  it("reports store failures at most once per interval (no log flood)", async () => {
    vi.useFakeTimers();
    try {
      rpcReturning({ data: null, error: { message: "down" } });
      for (let i = 0; i < 20; i += 1) await rateLimit(`flood-${i}`, { limit: 5, windowMs: 60_000 });
      expect(mocks.report).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(REPORT_INTERVAL_MS + 1);
      await rateLimit("flood-after", { limit: 5, windowMs: 60_000 });
      expect(mocks.report).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("rateLimit (failClosed)", () => {
  it("blocks instead of falling back when the store is unavailable", async () => {
    mocks.admin.mockReturnValue(null);
    const res = await rateLimit("fc", { limit: 5, windowMs: 60_000, failClosed: true });
    expect(res).toEqual({ ok: false, retryAfter: 60 });
  });

  it("blocks when the RPC fails", async () => {
    rpcReturning({ data: null, error: { message: "boom" } });
    expect((await rateLimit("fc2", { limit: 5, windowMs: 60_000, failClosed: true })).ok).toBe(false);
  });

  it("still uses the store's decision when it works", async () => {
    rpcReturning({ data: [{ ok: true, retry_after: 0 }], error: null });
    expect(await rateLimit("fc3", { limit: 5, windowMs: 60_000, failClosed: true })).toEqual({ ok: true, retryAfter: 0 });
  });
});
