import { describe, expect, it } from "vitest";
import {
  countByCategory,
  filterCatalog,
  formatStars,
  sortCatalog,
  type CatalogCardData,
} from "@/lib/catalog/view";

function card(over: Partial<CatalogCardData>): CatalogCardData {
  return {
    slug: "x",
    name: "X",
    subtitle: "",
    category: "개발",
    description: "",
    example: "",
    origin: "official",
    sourceLabel: "",
    license: null,
    tags: [],
    href: "/",
    external: false,
    installPrompt: null,
    level: null,
    details: null,
    similar: [],
    support: null,
    icon: null,
    facets: {},
    stars: null,
    order: 0,
    ...over,
  };
}

const items: CatalogCardData[] = [
  card({ slug: "notion", name: "Notion", category: "문서·메모", order: 0, stars: 4678, facets: { ai: ["claude", "chatgpt"], origin: ["official"] } }),
  card({ slug: "gmail", name: "Gmail", category: "메일·일정", order: 1, stars: null, facets: { ai: ["claude", "gemini"], origin: ["official"] } }),
  card({ slug: "desktop", name: "Desktop Commander", description: "터미널 명령", category: "내 컴퓨터", order: 2, stars: 10125, facets: { ai: ["claude"], origin: ["community"] } }),
];

describe("formatStars", () => {
  it.each([
    [999, "999"],
    [4678, "4.7천"],
    [10125, "1만"],
    [33958, "3.4만"],
    [183806, "18.4만"],
  ])("%d → %s", (n, out) => {
    expect(formatStars(n)).toBe(out);
  });
});

describe("filterCatalog", () => {
  it("returns everything with no conditions", () => {
    expect(filterCatalog(items, { category: null, query: "", facets: {} })).toHaveLength(3);
  });

  it("filters by category", () => {
    expect(filterCatalog(items, { category: "메일·일정", query: "", facets: {} }).map((i) => i.slug)).toEqual(["gmail"]);
  });

  it("ORs values inside a group and ANDs across groups", () => {
    const facets = { ai: ["chatgpt", "gemini"], origin: ["official"] };
    expect(filterCatalog(items, { category: null, query: "", facets }).map((i) => i.slug)).toEqual(["notion", "gmail"]);
    expect(filterCatalog(items, { category: null, query: "", facets: { ai: ["claude"], origin: ["community"] } }).map((i) => i.slug)).toEqual(["desktop"]);
  });

  it("matches the query against name and description, ignoring case and spaces", () => {
    expect(filterCatalog(items, { category: null, query: "notion", facets: {} }).map((i) => i.slug)).toEqual(["notion"]);
    expect(filterCatalog(items, { category: null, query: " 터미널 ", facets: {} }).map((i) => i.slug)).toEqual(["desktop"]);
  });
});

describe("sortCatalog", () => {
  it("keeps file order for popular", () => {
    expect(sortCatalog(items, "popular").map((i) => i.slug)).toEqual(["notion", "gmail", "desktop"]);
  });

  it("puts most stars first and items without stars last", () => {
    expect(sortCatalog(items, "stars").map((i) => i.slug)).toEqual(["desktop", "notion", "gmail"]);
  });

  it("sorts by Korean name", () => {
    expect(sortCatalog([card({ slug: "b", name: "파일" }), card({ slug: "a", name: "기억" })], "name").map((i) => i.slug)).toEqual(["a", "b"]);
  });

  it("does not mutate the input", () => {
    const copy = [...items];
    sortCatalog(items, "stars");
    expect(items).toEqual(copy);
  });
});

describe("countByCategory", () => {
  it("counts in the given category order and drops empty ones", () => {
    expect(countByCategory(items, ["메일·일정", "개발", "문서·메모", "내 컴퓨터"])).toEqual([
      { name: "메일·일정", count: 1 },
      { name: "문서·메모", count: 1 },
      { name: "내 컴퓨터", count: 1 },
    ]);
  });
});
