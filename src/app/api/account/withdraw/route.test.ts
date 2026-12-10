import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  getClaims: vi.fn(),
  deleteUser: vi.fn(),
  admin: { current: null as unknown },
  limit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: mocks.getUser, getClaims: mocks.getClaims } }),
}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => mocks.admin.current }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.limit }));

import { REAUTH_ERROR_CODE, REAUTH_MAX_AGE_SEC, WITHDRAW_MESSAGES } from "@/lib/me/withdraw";
import { POST } from "./route";

const URL_ = "https://promptfit.test/api/account/withdraw";

function request(init: { origin?: string | null; body?: unknown } = {}): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (init.origin !== null) headers.set("origin", init.origin ?? "https://promptfit.test");
  return new Request(URL_, {
    method: "POST",
    headers,
    body: JSON.stringify(init.body === undefined ? { confirm: "탈퇴" } : init.body),
  });
}

async function messageOf(res: Response): Promise<string> {
  return ((await res.json()) as { error: { message: string } }).error.message;
}

function claimsSignedInSecondsAgo(seconds: number) {
  const timestamp = Math.floor(Date.now() / 1000) - seconds;
  return { data: { claims: { sub: "user-1", amr: [{ method: "oauth", timestamp }] } }, error: null };
}

beforeEach(() => {
  mocks.getUser.mockReset().mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  mocks.getClaims.mockReset().mockResolvedValue(claimsSignedInSecondsAgo(30));
  mocks.deleteUser.mockReset().mockResolvedValue({ error: null });
  mocks.admin.current = { auth: { admin: { deleteUser: mocks.deleteUser } } };
  mocks.limit.mockReset().mockReturnValue({ ok: true, retryAfter: 0 });
});

describe("POST /api/account/withdraw", () => {
  it("같은 출처가 아니면 403이고 아무것도 지우지 않는다", async () => {
    for (const origin of ["https://evil.test", null]) {
      const res = await POST(request({ origin }));
      expect(res.status).toBe(403);
    }
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("확인 글자가 없거나 다르면 400", async () => {
    for (const body of [{}, { confirm: "네" }, { confirm: true }, "x"]) {
      const res = await POST(request({ body }));
      expect(res.status).toBe(400);
      expect(await messageOf(res)).toBe(WITHDRAW_MESSAGES.confirm);
    }
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("로그인하지 않았으면 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "no session" } });
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("요청이 너무 잦으면 429와 Retry-After", async () => {
    mocks.limit.mockReturnValue({ ok: false, retryAfter: 120 });
    const res = await POST(request());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("120");
  });

  it("관리자 키가 없으면 503", async () => {
    mocks.admin.current = null;
    const res = await POST(request());
    expect(res.status).toBe(503);
    expect(await messageOf(res)).toBe(WITHDRAW_MESSAGES.unavailable);
  });

  it("세션의 사용자만 지운다(본문의 아이디는 보지 않는다)", async () => {
    const res = await POST(request({ body: { confirm: "탈퇴", userId: "someone-else" } }));
    expect(res.status).toBe(200);
    expect(mocks.deleteUser).toHaveBeenCalledTimes(1);
    expect(mocks.deleteUser).toHaveBeenCalledWith("user-1");
  });

  it("지우기에 실패하면 500이고 원문 오류는 내보내지 않는다", async () => {
    mocks.deleteUser.mockResolvedValue({ error: { message: "db secret detail" } });
    const res = await POST(request());
    expect(res.status).toBe(500);
    expect(await messageOf(res)).toBe(WITHDRAW_MESSAGES.server);
  });

  it("로그인한 지 오래됐으면(소셜·이메일 공통) 403 reauth_required이고 지우지 않는다", async () => {
    mocks.getClaims.mockResolvedValue(claimsSignedInSecondsAgo(REAUTH_MAX_AGE_SEC + 60));
    const res = await POST(request());
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { message: string; code?: string } };
    expect(body.error.code).toBe(REAUTH_ERROR_CODE);
    expect(body.error.message).toBe(WITHDRAW_MESSAGES.reauth);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("세션 정보(claims)를 못 읽으면 재로그인을 요구한다", async () => {
    mocks.getClaims.mockResolvedValue({ data: null, error: { message: "bad jwt" } });
    const res = await POST(request());
    expect(res.status).toBe(403);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("방금 로그인했으면 통과한다", async () => {
    mocks.getClaims.mockResolvedValue(claimsSignedInSecondsAgo(5));
    const res = await POST(request());
    expect(res.status).toBe(200);
  });
});
