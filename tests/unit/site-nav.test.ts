import { describe, expect, it } from "vitest";
import { NAV, getNav } from "@/lib/site";

describe("getNav", () => {
  it("게시판이 '최신 소식' 바로 왼쪽에 있다", () => {
    const hrefs = getNav().map((item) => item.href);
    const board = hrefs.indexOf("/board");
    expect(board).toBeGreaterThan(-1);
    expect(hrefs[board + 1]).toBe("/news");
  });

  it("기존 항목은 그대로 유지된다", () => {
    const hrefs = NAV.map((item) => item.href);
    for (const href of ["/courses", "/guides", "/prompts", "/connectors", "/mcp", "/skills", "/news"]) {
      expect(hrefs).toContain(href);
    }
  });

  it("게시판 항목에는 배지가 없다", () => {
    const item = getNav().find((n) => n.href === "/board");
    expect(item?.label).toBe("게시판");
    expect(item && "badge" in item ? item.badge : undefined).toBeUndefined();
  });

  it("/community 메뉴는 없다", () => {
    expect(getNav().map((item) => item.href)).not.toContain("/community");
  });
});
