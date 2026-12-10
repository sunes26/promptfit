import { describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { getLessons, getVisibleCourses } from "@/lib/content";
import { getLatestWeek, newsItemPath, newsWeekPath } from "@/lib/news";
import { absoluteUrl } from "@/lib/seo/jsonld";

// 운영 빌드처럼 approved 강의만 본다(초안 강의 advanced-101/103/105 는 사이트맵에 없어야 한다).
vi.stubEnv("CONTENT_SHOW_DRAFTS", "0");
const urls = sitemap().map((e) => e.url);

describe("sitemap", () => {
  it("홈·목록·정적 문서를 포함한다", () => {
    for (const p of ["/", "/courses", "/guides", "/prompts", "/connectors", "/mcp", "/skills", "/news", newsWeekPath(getLatestWeek().slug), newsItemPath(getLatestWeek().slug, getLatestWeek().items[0].id), "/privacy", "/terms"]) {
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
  });

  it("준비 중(coming-soon) 코스는 어떤 주소도 사이트맵에 없다", () => {
    // 픽스처 기반의 준비 중 코스 숨김은 course-loader 테스트가, 여기서는 실제 콘텐츠에서 같은 규칙을 확인한다.
    for (const c of getVisibleCourses().filter((v) => v.status !== "open")) {
      expect(urls.some((u) => u.includes(`/courses/${c.slug}`))).toBe(false);
    }
  });

  it("열린 중급·고급 코스와 승인된 강의는 포함하고 초안 강의는 뺀다", () => {
    expect(urls).toContain(absoluteUrl("/courses/intermediate"));
    expect(urls).toContain(absoluteUrl("/courses/advanced"));
    expect(urls.some((u) => u.includes("/courses/intermediate/"))).toBe(true);
    expect(urls.some((u) => u.includes("/courses/advanced/"))).toBe(true);
    // 2026-12-10 공개: E0 폴더 일 맡기기, E2 웹사이트 올리기. E4 첫 에이전트 만들기는 아직 초안(영상·기준 도구 미정)
    for (const slug of ["folder-delegate", "publish-site"]) {
      expect(urls).toContain(absoluteUrl(`/courses/advanced/${slug}`));
    }
    expect(urls).not.toContain(absoluteUrl(`/courses/advanced/build-first-agent`));
  });

  it("숨김 전문가 코스는 어떤 주소도 사이트맵에 없다", () => {
    expect(urls).not.toContain(absoluteUrl("/courses/expert"));
    expect(urls.some((u) => u.includes("/courses/expert"))).toBe(false);
  });

  it("레벨 진단과 용어 사전은 포함하고, 경험자 경로(noindex)는 어떤 코스도 넣지 않는다", () => {
    expect(urls).toContain(absoluteUrl("/courses/diagnostic"));
    expect(urls).toContain(absoluteUrl("/glossary"));
    expect(urls.some((u) => u.endsWith("/experienced"))).toBe(false);
  });

  it("선택 모듈 강의도 코스가 열려 있으면 포함하고, 합쳐진 강의는 빠진다", () => {
    const open = new Set(getVisibleCourses().filter((c) => c.status === "open").map((c) => c.slug));
    for (const l of getLessons()) {
      if (open.has(l.course)) expect(urls).toContain(absoluteUrl(`/courses/${l.course}/${l.slug}`));
    }
    const lessonUrls = urls.filter((u) => /\/courses\/[a-z0-9-]+\/[a-z0-9-]+$/.test(u) && !u.endsWith("/diagnostic"));
    const known = new Set(getLessons().map((l) => absoluteUrl(`/courses/${l.course}/${l.slug}`)));
    for (const u of lessonUrls) expect(known.has(u), u).toBe(true);
  });

  it("스킬과 MCP 항목 페이지를 모두 포함한다", () => {
    for (const i of getSkillItems()) expect(urls).toContain(absoluteUrl(`/skills/${i.slug}`));
    for (const i of getMcpItems()) expect(urls).toContain(absoluteUrl(`/mcp/${i.slug}`));
  });

  it("항목 페이지의 lastModified는 상세의 업데이트 날짜다", () => {
    const humanizer = getSkillItems().find((i) => i.slug === "humanizer")!;
    const entry = sitemap().find((e) => e.url === absoluteUrl("/skills/humanizer"));
    expect(entry?.lastModified).toBe(humanizer.details?.updated);
    expect(entry?.priority).toBe(0.6);
    expect(entry?.changeFrequency).toBe("monthly");
  });

  it("lastModified는 고정된 날짜 문자열이다", () => {
    for (const e of sitemap()) expect(String(e.lastModified)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
