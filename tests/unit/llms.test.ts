import { describe, expect, it } from "vitest";
import { GET } from "@/app/llms.txt/route";
import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo/jsonld";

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
  it("마크다운이고 CDN 캐시 헤더가 있다", () => {
    expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600, s-maxage=86400");
  });

  it("llmstxt.org 형식: H1, 인용문 요약, H2 묶음 순서를 지킨다", async () => {
    const body = await bodyPromise;
    expect(body.startsWith("# 프롬핏 (Promptfit)\n\n> ")).toBe(true);
    const h2 = body.split("\n").filter((l) => l.startsWith("## "));
    expect(h2).toEqual(["## 코스", "## 가이드", "## 템플릿", "## 목록 페이지", "## 스킬", "## MCP 서버"]);
  });

  it("스킬 전체를 설명과 함께 항목 주소로 나열한다", async () => {
    const section = sectionOf(await bodyPromise, "스킬");
    const items = getSkillItems();
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) {
      expect(section).toContain(`- [${i.name}](${absoluteUrl(`/skills/${i.slug}`)}): ${i.description}`);
    }
    expect(section.split("\n").filter((l) => l.startsWith("- ")).length).toBe(items.length);
  });

  it("MCP 서버 전체를 설명과 함께 항목 주소로 나열한다", async () => {
    const section = sectionOf(await bodyPromise, "MCP 서버");
    const items = getMcpItems();
    for (const i of items) {
      expect(section).toContain(`- [${i.name}](${absoluteUrl(`/mcp/${i.slug}`)}): ${i.description}`);
    }
    expect(section.split("\n").filter((l) => l.startsWith("- ")).length).toBe(items.length);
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
