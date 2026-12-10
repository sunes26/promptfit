// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CONSENT_COOKIE, serializeConsentCookie } from "@/lib/auth/consent-cookie";

const rpc = vi.fn();
const exchange = vi.fn();
let cookieValue: string | undefined;

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { exchangeCodeForSession: exchange }, rpc }),
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === CONSENT_COOKIE && cookieValue ? { value: cookieValue } : undefined) }),
}));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));

import { GET } from "@/app/auth/callback/route";

const call = (query: string) => GET(new Request(`http://localhost:3000/auth/callback?${query}`));
const location = (res: Response) => res.headers.get("location");

beforeEach(() => {
  rpc.mockReset();
  exchange.mockReset();
  exchange.mockResolvedValue({ error: null });
  cookieValue = undefined;
});

describe("GET /auth/callback", () => {
  it("동의를 마친 계정은 next 로 간다", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    const res = await call("code=abc&next=/board");
    expect(location(res)).toBe("http://localhost:3000/board");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("my_consent_status");
  });

  it("동의 전이고 가입 화면 쿠키가 있으면 동의를 기록하고 쿠키를 지운다", async () => {
    cookieValue = serializeConsentCookie(true);
    rpc.mockResolvedValueOnce({ data: false, error: null }).mockResolvedValueOnce({ data: null, error: null });
    const res = await call("code=abc&next=/board");
    expect(location(res)).toBe("http://localhost:3000/board");
    expect(rpc).toHaveBeenLastCalledWith("record_consent", {
      p_over14: true,
      p_terms: true,
      p_privacy: true,
      p_marketing: true,
    });
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${CONSENT_COOKIE}=;`);
    expect(setCookie).toContain("Path=/auth/callback");
  });

  it("동의 전이고 쿠키가 없으면 동의 화면으로 간다(next 보존)", async () => {
    rpc.mockResolvedValueOnce({ data: false, error: null });
    const res = await call("code=abc&next=/board/write");
    expect(location(res)).toBe("http://localhost:3000/signup/consent?next=%2Fboard%2Fwrite");
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("깨진·오래된 쿠키는 믿지 않고 동의 화면으로 간다", async () => {
    cookieValue = serializeConsentCookie(false, Date.now() - 11 * 60 * 1000);
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(location(await call("code=abc"))).toBe("http://localhost:3000/signup/consent?next=%2F");
    cookieValue = "not-json";
    rpc.mockResolvedValueOnce({ data: false, error: null });
    expect(location(await call("code=abc"))).toBe("http://localhost:3000/signup/consent?next=%2F");
  });

  it("동의 기록이 실패하면 동의 화면으로 보낸다", async () => {
    cookieValue = serializeConsentCookie(false);
    rpc.mockResolvedValueOnce({ data: false, error: null }).mockResolvedValueOnce({ data: null, error: { message: "x" } });
    expect(location(await call("code=abc&next=/board"))).toBe("http://localhost:3000/signup/consent?next=%2Fboard");
  });

  it("바깥 주소 next 는 홈으로 바뀐다", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    expect(location(await call("code=abc&next=//evil.example"))).toBe("http://localhost:3000/");
  });

  it("코드 교환이 실패하면 /login?error=callback", async () => {
    exchange.mockResolvedValueOnce({ error: { message: "bad" } });
    expect(location(await call("code=abc"))).toBe("http://localhost:3000/login?error=callback");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("코드가 없으면 /login?error=callback, 가입 거절이면 error=signup", async () => {
    expect(location(await call(""))).toBe("http://localhost:3000/login?error=callback");
    expect(location(await call("error_description=Database+error+saving+new+user"))).toBe(
      "http://localhost:3000/login?error=signup",
    );
  });
});
