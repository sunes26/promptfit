// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  reset: vi.fn(),
  report: vi.fn(),
  server: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.server }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.report }));

import { RESET_MESSAGES } from "@/lib/auth/password-reset";
import { resetRateLimit } from "@/lib/rate-limit";
import { SITE } from "@/lib/site";
import { POST } from "./route";

function post(body: unknown, ip = "203.0.113.9"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetRateLimit();
  vi.clearAllMocks();
  mocks.reset.mockResolvedValue({ data: {}, error: null });
  mocks.server.mockResolvedValue({ auth: { resetPasswordForEmail: mocks.reset } });
});

describe("POST /api/auth/reset-password", () => {
  it("메일을 요청하고 돌아올 주소는 사이트 주소로 만든다", async () => {
    const res = await post({ email: " me@example.com " });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(mocks.reset).toHaveBeenCalledWith("me@example.com", {
      redirectTo: `${SITE.url}/auth/callback?next=/login/reset/new`,
    });
  });

  it("계정이 없어서 Supabase가 오류를 줘도 같은 성공 응답이고 오류는 기록만 한다", async () => {
    const ok = await (await post({ email: "a@example.com" })).json();
    mocks.reset.mockResolvedValue({ data: null, error: { message: "User not found" } });
    const res = await post({ email: "b@example.com" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(ok);
    expect(mocks.report).toHaveBeenCalledTimes(1);
  });

  it("Supabase 클라이언트가 던져도 같은 성공 응답이다", async () => {
    mocks.server.mockRejectedValue(new Error("env missing"));
    const res = await post({ email: "a@example.com" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(mocks.report).toHaveBeenCalledTimes(1);
  });

  it("형식이 틀린 이메일과 깨진 본문은 400이고 메일을 요청하지 않는다", async () => {
    for (const body of [{ email: "nope" }, { email: 3 }, {}, "{bad json"]) {
      const res = await post(body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ success: false, error: { message: RESET_MESSAGES.invalidEmail } });
    }
    expect(mocks.reset).not.toHaveBeenCalled();
  });

  it("같은 IP는 10분에 5번까지, 그 뒤는 429와 안내 문구", async () => {
    for (let i = 0; i < 5; i += 1) expect((await post({ email: `u${i}@example.com` })).status).toBe(200);
    const res = await post({ email: "u9@example.com" });
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).not.toBeNull();
    expect((await res.json()).error.message).toBe(RESET_MESSAGES.rateLimited);
    expect(mocks.reset).toHaveBeenCalledTimes(5);
  });

  it("같은 이메일은 IP가 달라도 1시간에 3번까지(대소문자 무시)", async () => {
    for (let i = 0; i < 3; i += 1) expect((await post({ email: "Me@Example.com" }, `198.51.100.${i}`)).status).toBe(200);
    const res = await post({ email: "me@example.com" }, "198.51.100.77");
    expect(res.status).toBe(429);
    expect((await res.json()).error.message).toBe(RESET_MESSAGES.rateLimited);
  });

  it("없는 계정에도 같은 횟수 제한이 걸린다(가입 여부 추측 방지)", async () => {
    mocks.reset.mockResolvedValue({ data: null, error: { message: "User not found" } });
    for (let i = 0; i < 3; i += 1) await post({ email: "ghost@example.com" }, `192.0.2.${i}`);
    expect((await post({ email: "ghost@example.com" }, "192.0.2.99")).status).toBe(429);
  });
});
