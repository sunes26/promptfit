import { describe, expect, it } from "vitest";
import {
  getMcpCatalog,
  getMcpItem,
  getMcpItems,
  getSkillCatalog,
  getSkillItem,
  getSkillItems,
  toListItem,
} from "@/lib/catalog";

describe("catalog item helpers", () => {
  it("returns a full skill with details and a details url", () => {
    const item = getSkillItem("humanizer");
    expect(item?.slug).toBe("humanizer");
    expect(item?.details?.steps.length).toBeGreaterThan(0);
    expect(item?.detailsUrl).toBe("/api/catalog/skills/humanizer");
  });

  it("returns a full MCP server with details and a details url", () => {
    const slug = getMcpCatalog().items[0].slug;
    const item = getMcpItem(slug);
    expect(item?.details).not.toBeNull();
    expect(item?.detailsUrl).toBe(`/api/catalog/mcp/${slug}`);
  });

  it("returns null for unknown slugs", () => {
    expect(getSkillItem("no-such-skill")).toBeNull();
    expect(getMcpItem("no-such-mcp")).toBeNull();
    expect(getSkillItem("")).toBeNull();
  });

  it("lists every full item", () => {
    expect(getSkillItems().map((i) => i.slug)).toEqual(getSkillCatalog().items.map((i) => i.slug));
    expect(getMcpItems().every((i) => i.details !== null)).toBe(true);
  });

  it("projects a list item without details and without touching the input", () => {
    const full = getSkillItem("humanizer")!;
    const snapshot = structuredClone(full);
    const list = toListItem(full);
    expect(list).not.toBe(full);
    expect(list.details).toBeNull();
    expect(list.detailsUrl).toBe("/api/catalog/skills/humanizer");
    expect(full.searchText).not.toBe("");
    expect(full.similar.length).toBeGreaterThan(0);
    // 검색 글·비슷한 항목은 목록 화면에 싣지 않고 따로 받아 간다
    expect(list.searchText).toBe("");
    expect(list.similar).toEqual([]);
    expect(list.staleMonths).toBe(full.staleMonths);
    expect(full).toEqual(snapshot);
    expect(full.details).not.toBeNull();
    expect(full.searchText).toBe(snapshot.searchText);
  });

  it("keeps connectors without a details url", () => {
    const connector = { ...getSkillItem("humanizer")!, details: null, detailsUrl: null };
    expect(toListItem(connector).detailsUrl).toBeNull();
  });
});
