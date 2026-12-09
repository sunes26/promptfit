// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Partial Prefetching에서는 쿠키가 프리렌더 중에도 풀려서, 세션 확인(getUser)이 Date.now()를 읽다가
 * "unstable value Date.now() while prerendering" 오류가 난다. 쿠키를 읽기 전에 io()로 요청 시점까지 기다려야 한다.
 */
describe("admin guard 프리렌더 방지", () => {
  const src = readFileSync("src/lib/admin/guard.ts", "utf8");

  it("next/cache의 io를 쓴다", () => {
    expect(src).toContain('import { io } from "next/cache"');
  });

  it("서버 클라이언트를 만들기(쿠키 읽기) 전에 await io()를 한다", () => {
    const ioAt = src.indexOf("await io()");
    const clientAt = src.indexOf("createSupabaseServerClient()", src.indexOf("async function resolve"));
    expect(ioAt).toBeGreaterThan(-1);
    expect(clientAt).toBeGreaterThan(-1);
    expect(ioAt).toBeLessThan(clientAt);
  });
});
