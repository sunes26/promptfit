import { describe, expect, it } from "vitest";
import {
  countByCategory,
  filterCatalog,
  formatDate,
  formatStars,
  licenseKind,
  monthsBetween,
  similarOf,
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
    detailsUrl: null,
    similar: [],
    searchText: "",
    staleMonths: null,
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

describe("filterCatalog searchText", () => {
  const withText = [card({ slug: "a", name: "가", searchText: "회의록 정리 가능" }), card({ slug: "b", name: "나" })];
  it("finds an item by detail text", () => {
    expect(filterCatalog(withText, { category: null, query: "회의록", facets: {} }).map((i) => i.slug)).toEqual(["a"]);
  });
  it("does not match words found nowhere", () => {
    expect(filterCatalog(withText, { category: null, query: "없는말", facets: {} })).toEqual([]);
  });
});

describe("filterCatalog extraText", () => {
  const list = [card({ slug: "a", name: "가" }), card({ slug: "b", name: "나" })];
  const q = (query: string) => ({ category: null, query, facets: {} });
  it("matches the lazily loaded text of an item", () => {
    expect(filterCatalog(list, q("회의록"), { a: "회의록 정리" }).map((i) => i.slug)).toEqual(["a"]);
  });
  it("finds nothing for that word without extraText", () => {
    expect(filterCatalog(list, q("회의록"))).toEqual([]);
    expect(filterCatalog(list, q("회의록"), {})).toEqual([]);
  });
  it("still matches base fields and ignores extra text of other slugs", () => {
    expect(filterCatalog(list, q("가"), { b: "다른 글" }).map((i) => i.slug)).toEqual(["a"]);
    expect(filterCatalog(list, q("다른글"), { b: "다른 글" }).map((i) => i.slug)).toEqual(["b"]);
  });
  it("does not read inherited keys of extraText", () => {
    expect(filterCatalog([card({ slug: "constructor" })], q("function"), {})).toEqual([]);
  });
});

describe("licenseKind", () => {
  it.each([
    [null, null],
    ["없음", "none"],
    ["미확인", "unclear"],
    ["기타(직접 확인)", "unclear"],
    ["MIT", "standard"],
    ["Apache 2.0(스킬마다 다름)", "standard"],
  ])("%s -> %s", (input, out) => {
    expect(licenseKind(input)).toBe(out);
  });
});

describe("monthsBetween", () => {
  it.each([
    ["2026-01-11", "2026-01-11", 0],
    ["2026-01-11", "2026-12-06", 10],
    ["2025-10-17", "2026-12-06", 13],
    ["2026-01-31", "2026-02-28", 0],
  ])("%s -> %s = %d", (a, b, n) => {
    expect(monthsBetween(a, b)).toBe(n);
  });
});

describe("formatDate", () => {
  it("writes the full Korean date", () => {
    expect(formatDate("2025-10-17")).toBe("2025년 10월 17일");
  });
});

describe("similarOf", () => {
  const f = (platform: string[], category: string) => ({ platform, category: [category] });
  const pool = [
    card({ slug: "self", category: "A", facets: f(["claude-code"], "A"), order: 0 }),
    card({ slug: "sameLow", category: "A", facets: f([], "A"), stars: 5, order: 1 }),
    card({ slug: "sameHigh", category: "A", facets: f([], "A"), stars: 50, order: 2 }),
    card({ slug: "otherShare", category: "B", facets: f(["claude-code"], "B"), order: 3 }),
    card({ slug: "otherNone", category: "B", facets: f(["other"], "B"), order: 4 }),
  ];
  it("excludes self and ranks same category first, ties by stars", () => {
    expect(similarOf(pool, "self", 2).map((s) => s.slug)).toEqual(["sameHigh", "sameLow"]);
  });
  it("fills from other categories sharing a facet value", () => {
    expect(similarOf(pool, "self", 3).map((s) => s.slug)).toEqual(["sameHigh", "sameLow", "otherShare"]);
  });
  it("never returns more than max and defaults to 3", () => {
    expect(similarOf(pool, "self", 1)).toHaveLength(1);
    expect(similarOf(pool, "self").length).toBeLessThanOrEqual(3);
  });
  it("returns empty for an unknown slug", () => {
    expect(similarOf(pool, "nope")).toEqual([]);
  });
  it("same-category with shared facet outranks same-category without", () => {
    const p = [
      card({ slug: "s", category: "A", facets: f(["claude-code"], "A") }),
      card({ slug: "x", category: "A", facets: f([], "A"), stars: 99 }),
      card({ slug: "y", category: "A", facets: f(["claude-code"], "A"), stars: 1 }),
    ];
    expect(similarOf(p, "s").map((i) => i.slug)).toEqual(["y", "x"]);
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
