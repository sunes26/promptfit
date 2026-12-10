import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  resolveClient: vi.fn(),
  limit: vi.fn(),
  report: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/board/action-context", () => ({ resolveAnonymousClient: mocks.resolveClient }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.limit }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.report }));

import { POST } from "./route";

const ORIGIN = "https://promptfit.test";

function call(id: string, init: { origin?: string | null; cookie?: string } = {}) {
  const headers = new Headers();
  if (init.origin !== null) headers.set("origin", init.origin ?? ORIGIN);
  if (init.cookie) headers.set("cookie", init.cookie);
  const request = new NextRequest(`${ORIGIN}/api/board/${id}/view`, { method: "POST", headers });
  return POST(request, { params: Promise.resolve({ id }) } as never);
}

beforeEach(() => {
  mocks.rpc.mockReset().mockResolvedValue({ error: null });
  mocks.resolveClient.mockReset().mockResolvedValue({ rpc: mocks.rpc });
  mocks.limit.mockReset().mockReturnValue({ ok: true, retryAfter: 0 });
  mocks.report.mockReset();
});

describe("POST /api/board/[id]/view", () => {
  it("쿠키가 없으면 rpc를 부르고 이 API 경로에만 가는 24시간 httpOnly 쿠키를 건다", async () => {
    const res = await call("12");
    expect(res.status).toBe(204);
    expect(mocks.rpc).toHaveBeenCalledWith("increment_post_views", { p_post_id: 12 });
    const cookie = res.cookies.get("bv_12");
    expect(cookie).toMatchObject({ value: "1", httpOnly: true, sameSite: "lax", maxAge: 86400, path: "/api/board/12/view" });
  });

  it("쿠키가 있으면 아무것도 세지 않고 쿠키도 다시 걸지 않는다", async () => {
    const res = await call("12", { cookie: "bv_12=1" });
    expect(res.status).toBe(204);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(res.cookies.get("bv_12")).toBeUndefined();
  });

  it("같은 출처가 아니면 403이고 세지 않는다", async () => {
    for (const origin of ["https://evil.test", null]) {
      expect((await call("12", { origin })).status).toBe(403);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("잘못된 id는 400이다", async () => {
    for (const id of ["abc", "0", "-1", "1.5", "12abc", "99999999999999999999"]) {
      expect((await call(id)).status).toBe(400);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("요청이 너무 많으면 429와 Retry-After", async () => {
    mocks.limit.mockReturnValue({ ok: false, retryAfter: 17 });
    const res = await call("12");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("17");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("rpc가 실패하면 쿠키를 걸지 않고 조용히 204", async () => {
    mocks.rpc.mockResolvedValue({ error: { message: "fail" } });
    const res = await call("12");
    expect(res.status).toBe(204);
    expect(res.cookies.get("bv_12")).toBeUndefined();
  });

  it("클라이언트가 없거나 던져도 던지지 않는다", async () => {
    mocks.resolveClient.mockResolvedValue(null);
    expect((await call("12")).status).toBe(204);
    mocks.resolveClient.mockRejectedValue(new Error("boom"));
    expect((await call("12")).status).toBe(204);
    expect(mocks.report).toHaveBeenCalled();
  });
});
