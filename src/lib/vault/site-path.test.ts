import { describe, expect, it } from "vitest";
import { isSitePath, isUuid } from "./site-path";

describe("isSitePath", () => {
  it("사이트 안 경로를 받는다", () => {
    for (const ok of ["/prompts/meeting-notes", "/board/12", "/courses/a/b?x=1#h"]) {
      expect(isSitePath(ok), ok).toBe(true);
    }
  });

  it("바깥 주소·스크립트 주소·공백이나 제어 문자가 섞인 경로를 막는다", () => {
    for (const bad of [
      "",
      "/",
      "//evil.com",
      "/\\evil.com",
      "/\t/evil.com",
      "/\n/evil.com",
      "/\r/evil.com",
      "/a b",
      "/a\u0000b",
      "javascript:alert(1)",
      "https://evil.com",
      "prompts/x",
    ]) {
      expect(isSitePath(bad), JSON.stringify(bad)).toBe(false);
    }
  });
});

describe("isUuid", () => {
  it("UUID만 받는다", () => {
    expect(isUuid("bc4c5e74-b7a1-4025-b319-5d7eb1c6b9d0")).toBe(true);
    for (const bad of ["", "../x", "abc", "bc4c5e74-b7a1-4025-b319-5d7eb1c6b9d0?x", "new"]) {
      expect(isUuid(bad), bad).toBe(false);
    }
  });
});
