import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getConnectorCatalog, getMcpCatalog, getSkillCatalog } from "@/lib/catalog";

describe("catalog content", () => {
  const catalogs = [
    ["mcp", getMcpCatalog()],
    ["skills", getSkillCatalog()],
  ] as const;

  it.each(catalogs)("%s has unique slugs and known categories", (_, catalog) => {
    const slugs = catalog.items.map((i) => i.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const item of catalog.items) expect(catalog.categories).toContain(item.category);
  });

  it.each(catalogs)("%s shows four repos in the strip", (_, catalog) => {
    expect(catalog.repos).toHaveLength(4);
  });

  it.each(catalogs)("%s links GitHub items to github.com and app items inside the site", (_, catalog) => {
    for (const item of catalog.items) {
      if (item.external) expect(item.href).toMatch(/^https:\/\/github\.com\//);
      else expect(item.href).toMatch(/^\/guides\//);
    }
  });

  it.each(catalogs)("%s has a star count for every repo it shows", (_, catalog) => {
    for (const repo of catalog.repos) expect(repo.stars).not.toBeNull();
    for (const item of catalog.items) {
      if (item.sourceLabel.includes("/")) expect(item.stars).not.toBeNull();
    }
  });

  it.each(catalogs)("%s has no detail newer than its lastVerified date", (_, catalog) => {
    for (const item of catalog.items) {
      const updated = item.details?.updated ?? "";
      expect(updated, item.slug).not.toBe("");
      expect(updated <= catalog.lastVerified, `${item.slug}: ${updated} > ${catalog.lastVerified}`).toBe(true);
    }
  });

  it("gives Claude Code install prompts to GitHub items only", () => {
    const mcp = getMcpCatalog().items;
    expect(mcp.find((i) => i.slug === "playwright")?.installPrompt).toBe(
      "이 MCP 서버를 설치하고 연결해 줘: https://github.com/microsoft/playwright-mcp",
    );
    for (const item of [...mcp, ...getSkillCatalog().items]) {
      if (item.installPrompt) expect(item.installPrompt).toContain(item.href);
    }
  });

  it("gives every skill an install prompt", () => {
    const skills = getSkillCatalog().items;
    expect(skills.find((i) => i.slug === "humanizer")?.installPrompt).toBe(
      "이 스킬을 설치해 줘: https://github.com/blader/humanizer",
    );
    expect(skills.every((i) => i.installPrompt !== null)).toBe(true);
  });

  it("builds MCP card labels", () => {
    const github = getMcpCatalog().items.find((i) => i.slug === "github");
    expect(github?.subtitle).toBe("주소로 직접 추가");
    expect(github?.sourceLabel).toMatch(/^github\/github-mcp-server · ★ [\d.]+만$/);
    expect(github?.tags.map((t) => t.label)).toEqual(["Claude", "ChatGPT"]);
  });

  it("lists only MCP servers, not app connectors", () => {
    const items = getMcpCatalog().items;
    expect(items.every((i) => i.subtitle !== "connector")).toBe(true);
    expect(items.every((i) => i.external)).toBe(true);
  });

  it("filters MCP servers and skills by category in the sidebar", () => {
    for (const catalog of [getMcpCatalog(), getSkillCatalog()]) {
      expect(catalog.items.every((i) => i.facets.category?.[0] === i.category)).toBe(true);
      expect(catalog.items.every((i) => catalog.categories.includes(i.category))).toBe(true);
    }
  });

  it.each([
    ["skills", () => getSkillCatalog().items],
    ["MCP servers", () => getMcpCatalog().items],
  ])("gives %s a level and a paste-ready first request", (_name, load) => {
    const items = load();
    for (const item of items) {
      expect(item.level).not.toBeNull();
      expect(item.details?.firstPrompt).not.toMatch(/\[[^\]\n]*\]/);
      expect(item.details?.steps.length).toBeGreaterThanOrEqual(2);
    }
    const slugs = items.map((i) => i.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(catalogs)("%s items all have searchText", (_, catalog) => {
    for (const item of catalog.items) expect(item.searchText.trim()).not.toBe("");
  });

  it("flags file-organizer as long without updates", () => {
    const organizer = getSkillCatalog().items.find((i) => i.slug === "file-organizer");
    expect(organizer?.staleMonths).not.toBeNull();
    expect(organizer?.staleMonths ?? 0).toBeGreaterThanOrEqual(6);
  });

  it("builds skill card labels", () => {
    const items = getSkillCatalog().items;
    const organizer = items.find((i) => i.slug === "file-organizer");
    expect(organizer?.subtitle).toBe("file-organizer");
    expect(organizer?.href).toBe(
      "https://github.com/ComposioHQ/awesome-claude-skills/tree/master/file-organizer",
    );
    expect(organizer?.tags.map((t) => t.label)).toEqual(["Claude Code", "다른 AI"]);
    const coauthoring = items.find((i) => i.slug === "doc-coauthoring");
    expect(coauthoring?.href).toBe("https://github.com/anthropics/skills/tree/main/skills/doc-coauthoring");
  });

  it("leaves out Anthropic skills that Claude.ai already includes", () => {
    const skills = getSkillCatalog();
    const builtIn = ["docx", "pdf", "pptx", "xlsx"];
    expect(skills.items.some((i) => builtIn.includes(i.slug) || builtIn.includes(i.subtitle ?? ""))).toBe(
      false,
    );
    expect(skills.repos.map((r) => r.name)).toContain("anthropics/skills");
  });

  describe("connectors", () => {
    const connectors = getConnectorCatalog();

    it("has unique slugs, known categories and three AI support cells per item", () => {
      const slugs = connectors.items.map((i) => i.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const item of connectors.items) {
        expect(connectors.categories).toContain(item.category);
        expect(item.support?.map((s) => s.tool)).toEqual(["claude", "chatgpt", "gemini"]);
      }
    });

    it("labels support states for the card", () => {
      const notion = connectors.items.find((i) => i.slug === "notion");
      expect(notion?.support?.map((s) => s.label)).toEqual(["가능", "가능", "없음"]);
      const canva = connectors.items.find((i) => i.slug === "canva");
      expect(canva?.support?.[2].label).toBe("한국어 안 됨");
    });

    it("builds filter facets from supported AIs and categories", () => {
      const notion = connectors.items.find((i) => i.slug === "notion");
      expect(notion?.facets.ai).toEqual(["claude", "chatgpt"]);
      expect(notion?.facets.category).toEqual([notion?.category]);
      expect(notion?.facets.free).toBeUndefined();
    });

    it("has a logo file for every connector", () => {
      for (const item of connectors.items) {
        expect(item.icon).toBe(`/img/connectors/${item.slug}.svg`);
        expect(fs.existsSync(path.join(process.cwd(), "public", item.icon ?? ""))).toBe(true);
      }
    });

    it("links every connector to the connectors guide and shows the maker", () => {
      for (const item of connectors.items) {
        expect(item.href).toBe("/guides/basics/connectors");
        expect(item.external).toBe(false);
      }
      expect(connectors.items.find((i) => i.slug === "gmail")?.subtitle).toBe("Google");
    });
  });
});
