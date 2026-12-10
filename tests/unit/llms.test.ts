import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { coreMinutes, formatStudyTime, lessonCount } from "@/components/learn/course-stats";
import { lessonLabel } from "@/components/learn/lesson-label";
import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { getCourse, getLessons } from "@/lib/content";
import { getAllWeeks, newsWeekPath } from "@/lib/news";
import { absoluteUrl } from "@/lib/seo/jsonld";
import { LEGAL_CONTACT_EMAIL } from "@/content-legal/types";

// 운영 빌드처럼 approved 강의만 본다(초안 강의는 어디에도 나오면 안 된다).
vi.stubEnv("CONTENT_SHOW_DRAFTS", "0");
const res = GET();
const bodyPromise = res.text();

function sectionOf(body: string, heading: string): string {
  const start = body.indexOf(`## ${heading}\n`);
  if (start < 0) return "";
  const rest = body.slice(start + heading.length + 4);
  const end = rest.indexOf("\n## ");
  return end < 0 ? rest : rest.slice(0, end);
}

describe("llms.txt", () => {
  it("머리말에 운영 주체와 문의 메일을 적는다", async () => {
    const head = (await bodyPromise).split("## ")[0];
    expect(head).toContain("운영: 프롬핏 운영자(대표)");
    expect(head).toContain(LEGAL_CONTACT_EMAIL);
  });

  it("마크다운이고 CDN 캐시 헤더가 있다", () => {
    expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600, s-maxage=86400");
  });

  it("llmstxt.org 형식: H1, 인용문 요약, H2 묶음 순서를 지킨다", async () => {
    const body = await bodyPromise;
    expect(body.startsWith("# 프롬핏 (Promptfit)\n\n> ")).toBe(true);
    const h2 = body.split("\n").filter((l) => l.startsWith("## "));
    expect(h2).toEqual([
      "## 코스",
      "## 가이드",
      "## 템플릿",
      "## 최신 소식",
      "## 목록 페이지",
      "## 사이트 정보",
      "## Optional",
    ]);
  });

  it("코스 묶음에는 열린 초·중·고급이 있고 숨김 전문가 코스·초안 강의는 없다", async () => {
    const body = await bodyPromise;
    const section = sectionOf(body, "코스");
    for (const c of ["beginner", "intermediate", "advanced"]) {
      expect(section).toContain(`](${absoluteUrl(`/courses/${c}`)})`);
    }
    expect(section).not.toContain("/courses/expert");
    expect(body).not.toContain("전문가 코스");
    // 2026-12-10 공개: E0 폴더 일 맡기기, E2 웹사이트 올리기. E4 첫 에이전트 만들기는 아직 초안(영상·기준 도구 미정)
    for (const slug of ["folder-delegate", "publish-site"]) {
      expect(body).toContain(`/courses/advanced/${slug}`);
    }
    expect(body).not.toContain(`/courses/advanced/build-first-agent`);
  });

  it("초급 코스 줄에 핵심 강 수와 시간을 쓰고 강 줄에 번호 표시와 분량을 쓴다", async () => {
    const section = sectionOf(await bodyPromise, "코스");
    const beginner = getCourse("beginner")!;
    expect(section).toContain(`(핵심 ${lessonCount(beginner)}강 · ${formatStudyTime(coreMinutes(beginner))}`);
    const first = getLessons("beginner")[0];
    expect(section).toContain(`[${beginner.title} ${lessonLabel(first)} ${first.title}]`);
    expect(section).toContain(`(약 ${first.minutes}분`);
  });

  it("합쳐진 강과 숨김 코스의 주소는 어디에도 없다", async () => {
    const body = await bodyPromise;
    expect(body).not.toContain("/courses/expert");
    const lessonSlugs = new Set(getLessons().map((l) => l.slug));
    for (const m of body.matchAll(/\/courses\/beginner\/([a-z0-9-]+)\)/g))
      expect(lessonSlugs.has(m[1])).toBe(true);
  });

  it("스킬 전체를 설명과 함께 항목 주소로 Optional에 나열한다", async () => {
    const body = await bodyPromise;
    const section = sectionOf(body, "Optional");
    const items = getSkillItems();
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) {
      expect(section).toContain(`- [${i.name}](${absoluteUrl(`/skills/${i.slug}`)}): ${i.description}`);
    }
    expect(sectionOf(body, "코스")).not.toContain("/skills/");
  });

  it("MCP 서버 전체를 설명과 함께 항목 주소로 Optional에 나열한다", async () => {
    const section = sectionOf(await bodyPromise, "Optional");
    for (const i of getMcpItems()) {
      expect(section).toContain(`- [${i.name}](${absoluteUrl(`/mcp/${i.slug}`)}): ${i.description}`);
    }
  });

  it("Optional은 맨 끝 H2이고 목록 줄로만 이뤄진다", async () => {
    const body = await bodyPromise;
    const h2 = body.split("\n").filter((l) => l.startsWith("## "));
    expect(h2.at(-1)).toBe("## Optional");
    const lines = sectionOf(body, "Optional")
      .split("\n")
      .filter((l) => l.trim() !== "");
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l.startsWith("- [")).toBe(true);
  });

  it("진단·소개·문의·개인정보·약관 페이지를 안내하고 게시판은 넣지 않는다", async () => {
    const body = await bodyPromise;
    expect(sectionOf(body, "목록 페이지")).toContain(`](${absoluteUrl("/courses/diagnostic")})`);
    const info = sectionOf(body, "사이트 정보");
    for (const p of ["/about", "/contact", "/privacy", "/terms"]) expect(info).toContain(`](${absoluteUrl(p)})`);
    expect(body).not.toContain("/board");
  });

  it("최신 소식 본문은 최근 4주차까지만 풀고 나머지는 Optional로 내린다", async () => {
    const body = await bodyPromise;
    const news = sectionOf(body, "최신 소식");
    const optional = sectionOf(body, "Optional");
    getAllWeeks().forEach((w, idx) => {
      const url = `](${absoluteUrl(newsWeekPath(w.slug))})`;
      expect(idx < 4 ? news : optional).toContain(url);
      expect(idx < 4 ? optional : news).not.toContain(url);
    });
  });

  it("목록 페이지 4곳을 안내한다", async () => {
    const section = sectionOf(await bodyPromise, "목록 페이지");
    for (const p of ["/connectors", "/mcp", "/skills", "/prompts"]) {
      expect(section).toContain(`](${absoluteUrl(p)})`);
    }
  });

  it("설명이 여러 줄이어도 항목은 한 줄이다", async () => {
    const body = await bodyPromise;
    for (const l of body.split("\n")) {
      if (l.startsWith("- [")) expect(l).toMatch(/^- \[.+\]\(https?:\/\/[^)]+\): .+$/);
    }
  });
});
