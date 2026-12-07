import { describe, expect, it } from "vitest";
import { DEFER_PREFETCH_HREFS, shouldDeferPrefetch } from "./prefetch";

describe("prefetch", () => {
  it("메뉴와 푸터가 함께 쓰는 미룰 경로를 한곳에서 정한다", () => {
    expect([...DEFER_PREFETCH_HREFS]).toEqual(["/skills", "/mcp"]);
    expect(shouldDeferPrefetch("/mcp")).toBe(true);
    expect(shouldDeferPrefetch("/prompts")).toBe(false);
  });
});
