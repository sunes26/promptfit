import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
let capturedOptions: {
  cookies: {
    getAll: () => { name: string; value: string }[];
    setAll: (c: { name: string; value: string; options?: object }[], h?: Record<string, string>) => void;
  };
} | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: typeof capturedOptions) => {
    capturedOptions = options;
    return { auth: { getClaims } };
  },
}));

import { hasSupabaseSessionCookie, refreshSupabaseSession } from "./proxy-session";

const ENV = { url: "https://abc.supabase.co", publishableKey: "sb_publishable_test_key_1234567890" };

function requestWith(cookie?: string): NextRequest {
  return new NextRequest("http://localhost/board", cookie ? { headers: { cookie } } : undefined);
}

beforeEach(() => {
  getClaims.mockReset();
  capturedOptions = null;
});

describe("hasSupabaseSessionCookie", () => {
  it("세션 쿠키(조각 포함)가 있을 때만 true", () => {
    expect(hasSupabaseSessionCookie(["sb-abc-auth-token"])).toBe(true);
    expect(hasSupabaseSessionCookie(["theme", "sb-abc-auth-token.0", "sb-abc-auth-token.1"])).toBe(true);
    expect(hasSupabaseSessionCookie(["theme", "bv_12"])).toBe(false);
    expect(hasSupabaseSessionCookie(["sb-abc-auth-token-code-verifier"])).toBe(false);
    expect(hasSupabaseSessionCookie([])).toBe(false);
  });
});

describe("refreshSupabaseSession", () => {
  it("세션 쿠키가 없으면 Supabase를 부르지 않는다", async () => {
    const res = await refreshSupabaseSession(requestWith("theme=dark"), () => NextResponse.next(), ENV);
    expect(getClaims).not.toHaveBeenCalled();
    expect(res).toBeInstanceOf(NextResponse);
  });

  it("env가 없으면 부르지 않는다", async () => {
    await refreshSupabaseSession(requestWith("sb-abc-auth-token=x"), () => NextResponse.next(), null);
    expect(getClaims).not.toHaveBeenCalled();
  });

  it("세션 쿠키가 있으면 getClaims로 확인하고, 갱신된 쿠키를 응답에 싣는다", async () => {
    getClaims.mockImplementation(async () => {
      capturedOptions?.cookies.setAll([{ name: "sb-abc-auth-token", value: "new", options: { path: "/" } }], {
        "Cache-Control": "private, no-store",
      });
      return { data: { claims: {} }, error: null };
    });
    const res = await refreshSupabaseSession(requestWith("sb-abc-auth-token=old"), () => NextResponse.next(), ENV);
    expect(getClaims).toHaveBeenCalledOnce();
    expect(res.cookies.get("sb-abc-auth-token")?.value).toBe("new");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("갱신이 실패하거나 오래 걸려도 페이지를 막지 않는다", async () => {
    getClaims.mockRejectedValue(new Error("network"));
    const res = await refreshSupabaseSession(requestWith("sb-abc-auth-token=old"), () => NextResponse.next(), ENV);
    expect(res).toBeInstanceOf(NextResponse);

    getClaims.mockImplementation(() => new Promise(() => undefined));
    const slow = await refreshSupabaseSession(requestWith("sb-abc-auth-token=old"), () => NextResponse.next(), ENV, 20);
    expect(slow).toBeInstanceOf(NextResponse);
  });
});
