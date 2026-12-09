import { describe, expect, it } from "vitest";
import { loginHref } from "./login-href";

describe("loginHref", () => {
  it("현재 경로를 next로 싣는다", () => {
    expect(loginHref("/board/7")).toBe("/login?next=%2Fboard%2F7");
  });
  it("경로가 없거나 사이트 밖이면 게시판으로 돌아오게 한다", () => {
    expect(loginHref(null)).toBe("/login?next=%2Fboard");
    expect(loginHref("https://evil.example")).toBe("/login?next=%2Fboard");
  });
});
