import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const exists = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/board/post-exists", () => ({ boardPostExists: (...a: unknown[]) => exists(...a) }));
vi.mock("@/lib/supabase/proxy-session", () => ({
  refreshSupabaseSession: (...a: unknown[]) => refresh(...a),
  hasSupabaseSessionCookie: (names: readonly string[]) => names.some((n) => n.startsWith("sb-")),
}));

import { config, proxy } from "./proxy";

const req = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : undefined);

beforeEach(() => {
  exists.mockReset().mockResolvedValue(true);
  refresh.mockReset().mockImplementation(async () => NextResponse.next());
});

describe("proxy", () => {
  it("게시판·관리자 경로에서만 돈다", () => {
    expect(config.matcher).toEqual(["/board/:path*", "/admin/:path*"]);
  });

  it("로그인 쿠키가 없으면 /admin은 404 화면으로 다시 쓰고 존재를 드러내지 않는다", async () => {
    for (const path of ["/admin", "/admin/reports", "/admin/inbox/contact"]) {
      const res = await proxy(req(path));
      expect(res.headers.get("x-middleware-rewrite")).toContain("/_board-post-not-found");
    }
    expect(refresh).not.toHaveBeenCalled();
  });

  it("로그인 쿠키가 있으면 /admin은 세션만 갱신하고 통과한다(운영자 판단은 페이지 가드)", async () => {
    await proxy(req("/admin/reports", "sb-proj-auth-token=abc"));
    expect(refresh).toHaveBeenCalledOnce();
    expect(exists).not.toHaveBeenCalled();
  });

  it("없는 글은 404 화면으로 다시 쓰고 세션 갱신은 하지 않는다", async () => {
    exists.mockResolvedValue(false);
    const res = await proxy(req("/board/999999"));
    expect(res.headers.get("x-middleware-rewrite")).toContain("/_board-post-not-found");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("있는 글은 세션을 갱신하고 통과한다", async () => {
    await proxy(req("/board/12"));
    expect(exists).toHaveBeenCalledWith("12", expect.anything());
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("수정 화면도 없는 글이면 404로 다시 쓴다", async () => {
    exists.mockResolvedValue(false);
    const res = await proxy(req("/board/999999/edit"));
    expect(res.headers.get("x-middleware-rewrite")).toContain("/_board-post-not-found");
    expect(exists).toHaveBeenCalledWith("999999", expect.anything());
  });

  it("그 밖의 깊은 경로는 존재 확인을 하지 않는다", async () => {
    await proxy(req("/board/12/other"));
    await proxy(req("/board/12/edit/x"));
    expect(exists).not.toHaveBeenCalled();
  });

  it("목록·작성 화면은 존재 확인 없이 세션만 갱신한다", async () => {
    await proxy(req("/board"));
    await proxy(req("/board/write"));
    expect(exists).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledTimes(2);
  });
});
