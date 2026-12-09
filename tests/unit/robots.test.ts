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

  it("API·개발용·관리자 경로는 계속 막는다", () => {
    for (const rule of rules) {
      expect([rule.disallow ?? []].flat()).toEqual(expect.arrayContaining(["/api/", "/dev/", "/admin/"]));
    }
  });

  it("sitemap 주소를 알려 준다", () => {
    expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  });
});

// AI·검색 크롤러 정책 고정: 현재 정책은 "전부 허용"이다(/api/, /dev/, /admin/ 제외). 정책을 바꾸려면 이 표를 함께 고친다.
describe("AI 크롤러 정책(현상 고정)", () => {
  const rules = [robots().rules].flat();
  const find = (ua: string) => rules.find((r) => [r.userAgent ?? []].flat().includes(ua));

  it.each(["GPTBot", "OAI-SearchBot", "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended"])(
    "%s는 명시적으로 허용한다",
    (ua) => {
      expect(find(ua)).toMatchObject({ allow: "/", disallow: ["/api/", "/dev/", "/admin/"] });
    },
  );

  it.each(["CCBot", "anthropic-ai", "ChatGPT-User", "Applebot-Extended", "Bytespider", "cohere-ai", "Meta-ExternalAgent", "Yeti", "Daumoa", "Bingbot"])(
    "%s는 개별 규칙이 없고 * 규칙(허용)을 따른다",
    (ua) => {
      expect(find(ua)).toBeUndefined();
    },
  );

  it("어떤 봇도 사이트 전체(/)를 막지 않는다", () => {
    for (const rule of rules) {
      expect([rule.disallow ?? []].flat()).not.toContain("/");
    }
  });

  it("* 규칙은 전체 허용이다", () => {
    expect(find("*")).toMatchObject({ allow: "/" });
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
