import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { getMcpCatalog, getSkillCatalog } from "@/lib/catalog";
import { buildSearchDocs, buildSearchIndex } from "@/lib/search/build-index";
import { DESCRIPTION_LENGTH, catalogSearchDocs, searchDescription } from "@/lib/search/catalog-docs";
import { TYPE_LABEL, TYPE_ORDER } from "@/lib/search/options";
import { runSearch, vocabularySources } from "@/lib/search/query";

describe("카탈로그 검색 문서", () => {
  const skills = getSkillCatalog();
  const mcp = getMcpCatalog();
  const docs = buildSearchDocs();

  it("스킬과 MCP 항목마다 문서가 하나씩 있다", () => {
    expect(docs.filter((d) => d.type === "skill")).toHaveLength(skills.items.length);
    expect(docs.filter((d) => d.type === "mcp")).toHaveLength(mcp.items.length);
  });

  it("id는 전체에서 겹치지 않는다", () => {
    const ids = docs.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("제목은 이름, 설명은 설명, 주소는 항목 페이지다", () => {
    const item = skills.items[0]!;
    const doc = docs.find((d) => d.id === `skill:${item.slug}`)!;
    expect(doc.title).toBe(item.name);
    expect(doc.description).toBe(searchDescription(item.description));
    expect(doc.url).toBe(`/skills/${item.slug}`);
    expect(doc.verified).toBe(skills.lastVerified);
    const m = mcp.items[0]!;
    expect(docs.find((d) => d.id === `mcp:${m.slug}`)?.url).toBe(`/mcp/${m.slug}`);
  });

  it("본문에는 영문명과 분류만 담고, 검색용 긴 글은 싣지 않는다", () => {
    const item = skills.items.find((i) => i.subtitle && i.searchText)!;
    const doc = docs.find((d) => d.id === `skill:${item.slug}`)!;
    expect(doc.text).toBe(`${item.subtitle} ${item.category}`);
    expect(doc.text).not.toContain(item.searchText.slice(0, 20));
  });

  it("영문명·분류·설명 단어로도 항목을 찾는다", () => {
    const index = buildSearchIndex(docs);
    const item = skills.items.find((i) => /^[a-z-]+$/i.test(i.subtitle))!;
    expect(runSearch(index, item.category).hits.length).toBeGreaterThan(0);
    const word = item.description.split(/\s+/).find((w) => w.length >= 3)!;
    expect(runSearch(index, word).hits.some((h) => h.id === `skill:${item.slug}`)).toBe(true);
  });

  it("도구 표시는 쓸 수 있는 도구 이름만 담는다", () => {
    for (const d of catalogSearchDocs()) {
      for (const t of d.tools) expect(["chatgpt", "claude", "gemini", "etc"]).toContain(t);
    }
  });

  it("스킬 이름으로 검색하면 스킬 문서가 나온다", () => {
    const index = buildSearchIndex(docs);
    const skill = skills.items.find((i) => /^[a-z-]+$/i.test(i.subtitle))!;
    const hits = runSearch(index, skill.subtitle).hits;
    expect(hits.some((h) => h.id === `skill:${skill.slug}`)).toBe(true);
  });

  it("MCP 이름으로 검색하면 MCP 문서가 나온다", () => {
    const index = buildSearchIndex(docs);
    const item = mcp.items[0]!;
    const hits = runSearch(index, item.name).hits;
    expect(hits.some((h) => h.id === `mcp:${item.slug}` && h.type === "mcp")).toBe(true);
  });

  it("유형 이름표와 순서에 스킬·MCP가 있다", () => {
    expect(TYPE_LABEL.skill).toBe("스킬");
    expect(TYPE_LABEL.mcp).toBe("MCP");
    expect(TYPE_ORDER).toEqual(["lesson", "guide", "prompt", "skill", "mcp"]);
  });

  it("입력을 바꾸지 않는다", () => {
    const before = JSON.stringify(skills.items);
    catalogSearchDocs();
    expect(JSON.stringify(skills.items)).toBe(before);
  });

  it("오타 사전에는 스킬·MCP 이름을 넣지 않는다", () => {
    const index = buildSearchIndex(docs);
    const { titles } = vocabularySources(index);
    for (const i of [...skills.items, ...mcp.items]) expect(titles).not.toContain(i.name);
    expect(titles.length).toBe(docs.filter((d) => d.type !== "skill" && d.type !== "mcp").length);
  });

  it("검색 설명은 첫 문장을 낱말 경계에서 잘라 싣는다", () => {
    expect(searchDescription("짧은 설명이에요.")).toBe("짧은 설명이에요.");
    expect(searchDescription("첫 문장이에요. 둘째 문장이에요.")).toBe("첫 문장이에요.");
    const long = searchDescription("채용 공고를 읽고 거기에 맞춰 내 이력서를 다시 써 줘요 그리고 더 많은 말이 이어져요.");
    expect(long.endsWith("…")).toBe(true);
    expect(Array.from(long).length).toBeLessThanOrEqual(DESCRIPTION_LENGTH + 1);
    expect(long).not.toMatch(/ …$/);
    expect(searchDescription("가".repeat(100))).toBe(`${"가".repeat(DESCRIPTION_LENGTH)}…`);
  });

  it("검색 색인(gzip)이 120KB를 넘지 않는다", () => {
    // 초·중·고급 3개 코스(강의 약 50개) + 가이드·템플릿·카탈로그. 템플릿 64개 기준 약 105KB라 2026-12-11에 93KB에서 상향(약 15% 여유).
    // 색인은 검색 화면을 열 때만 받는다(/search-index.json).
    const size = gzipSync(JSON.stringify(buildSearchIndex(docs)), { level: 9 }).length;
    expect(size).toBeLessThan(120_000);
  });
});
