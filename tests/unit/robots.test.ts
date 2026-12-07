import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { metadata as meMetadata } from "@/app/me/page";
import { metadata as searchMetadata } from "@/app/search/page";

describe("robots", () => {
  const rules = [robots().rules].flat();

  it("noindex 페이지(/search)는 막지 않는다 — 막으면 크롤러가 noindex를 읽지 못한다", () => {
    for (const rule of rules) {
      const disallow = [rule.disallow ?? []].flat();
      expect(disallow).not.toContain("/search");
    }
  });

  it("API와 개발용 경로는 계속 막는다", () => {
    for (const rule of rules) {
      expect([rule.disallow ?? []].flat()).toEqual(expect.arrayContaining(["/api/", "/dev/"]));
    }
  });

  it("sitemap 주소를 알려 준다", () => {
    expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  });
});

describe("noindex 페이지 메타데이터", () => {
  it("/search는 noindex이고 canonical이 없다", () => {
    expect(searchMetadata.robots).toMatchObject({ index: false });
    expect(searchMetadata.alternates?.canonical).toBeUndefined();
  });

  it("/me는 noindex이고 canonical이 없다", () => {
    expect(meMetadata.robots).toMatchObject({ index: false });
    expect(meMetadata.alternates?.canonical).toBeUndefined();
  });
});
