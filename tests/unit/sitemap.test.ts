import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { absoluteUrl } from "@/lib/seo/jsonld";

const urls = sitemap().map((e) => e.url);

describe("sitemap", () => {
  it("홈·목록·정적 문서를 포함한다", () => {
    for (const p of ["/", "/courses", "/guides", "/prompts", "/connectors", "/mcp", "/skills", "/privacy", "/terms"]) {
      expect(urls).toContain(absoluteUrl(p));
    }
  });

  it("열린 코스와 강의 URL을 포함한다", () => {
    expect(urls).toContain(absoluteUrl("/courses/beginner"));
    expect(urls).toContain(absoluteUrl("/courses/beginner/be-specific"));
  });

  it("가이드와 템플릿 URL을 포함한다", () => {
    expect(urls).toContain(absoluteUrl("/guides/chatgpt/meeting-notes-action-items"));
    expect(urls).toContain(absoluteUrl("/prompts/apology-email"));
  });

  it("가이드가 있는 묶음 목록만 포함한다", () => {
    expect(urls).toContain(absoluteUrl("/guides/chatgpt"));
    expect(urls).not.toContain(absoluteUrl("/guides/etc"));
  });

  it("/all, ?tab, 검색, 준비 중 코스는 제외한다", () => {
    expect(urls.some((u) => u.endsWith("/all"))).toBe(false);
    expect(urls.some((u) => u.includes("?"))).toBe(false);
    expect(urls.some((u) => u.includes("/search"))).toBe(false);
    expect(urls).not.toContain(absoluteUrl("/courses/intermediate"));
    expect(urls).not.toContain(absoluteUrl("/courses/advanced"));
  });

  it("lastModified는 고정된 날짜 문자열이다", () => {
    for (const e of sitemap()) expect(String(e.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
