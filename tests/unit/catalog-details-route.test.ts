import { describe, expect, it } from "vitest";
import { GET as getSkill, generateStaticParams as skillParams } from "@/app/api/catalog/skills/[slug]/route";
import { GET as getMcp, generateStaticParams as mcpParams } from "@/app/api/catalog/mcp/[slug]/route";
import { GET as getSearch, generateStaticParams as searchParams } from "@/app/api/catalog/search/[kind]/route";
import { getMcpItems, getSkillItems } from "@/lib/catalog";

const OK_CACHE = "public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400";
const NOT_FOUND_CACHE = "public, max-age=60, s-maxage=60";
const kindCtx = (kind: string) => ({ params: Promise.resolve({ kind }) });

const ctx = (slug: string) => ({ params: Promise.resolve({ slug }) });
const req = (path: string) => new Request(`http://localhost${path}`);

describe("catalog details routes", () => {
  it("returns skill details as JSON", async () => {
    const res = await getSkill(req("/api/catalog/skills/humanizer"), ctx("humanizer"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.details.steps.length).toBeGreaterThan(0);
    expect(typeof body.details.updated).toBe("string");
  });

  it("returns similar items next to the details (they are not in the list payload)", async () => {
    const full = getSkillItems().find((i) => i.slug === "humanizer")!;
    expect(full.similar.length).toBeGreaterThan(0);
    const body = await (await getSkill(req("/x"), ctx("humanizer"))).json();
    expect(body.similar).toEqual(full.similar);
    const mcp = getMcpItems()[0];
    const mcpBody = await (await getMcp(req("/x"), ctx(mcp.slug))).json();
    expect(mcpBody.similar).toEqual(mcp.similar);
  });

  it("caches successful details for an hour in browsers and a year on the CDN", async () => {
    for (const [get, slug] of [
      [getSkill, "humanizer"],
      [getMcp, getMcpItems()[0].slug],
    ] as const) {
      const res = await get(req("/x"), ctx(slug));
      expect(res.headers.get("Cache-Control")).toBe(OK_CACHE);
    }
  });

  it("caches 404s only briefly", async () => {
    for (const get of [getSkill, getMcp]) {
      const res = await get(req("/x"), ctx("nope"));
      expect(res.headers.get("Cache-Control")).toBe(NOT_FOUND_CACHE);
    }
  });

  it("returns MCP details as JSON", async () => {
    const slug = getMcpItems()[0].slug;
    const res = await getMcp(req(`/api/catalog/mcp/${slug}`), ctx(slug));
    expect(res.status).toBe(200);
    expect((await res.json()).details.firstPrompt).toBeTruthy();
  });

  it("answers 404 JSON for unknown slugs", async () => {
    for (const get of [getSkill, getMcp]) {
      const res = await get(req("/x"), ctx("nope"));
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: "not found" });
    }
  });

  it("prerenders every known slug", async () => {
    expect(await skillParams()).toEqual(getSkillItems().map((i) => ({ slug: i.slug })));
    expect(await mcpParams()).toEqual(getMcpItems().map((i) => ({ slug: i.slug })));
  });
});

describe("catalog search text route", () => {
  it.each([
    ["skills", getSkillItems],
    ["mcp", getMcpItems],
  ] as const)("returns a slug to search text map for %s", async (kind, items) => {
    const res = await getSearch(req(`/api/catalog/search/${kind}`), kindCtx(kind));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Cache-Control")).toBe(OK_CACHE);
    const body = (await res.json()) as Record<string, string>;
    const full = items();
    expect(Object.keys(body)).toEqual(full.map((i) => i.slug));
    for (const item of full) expect(body[item.slug]).toBe(item.searchText);
  });

  it("answers 404 for other kinds", async () => {
    for (const kind of ["x", "connectors", ""]) {
      const res = await getSearch(req("/x"), kindCtx(kind));
      expect(res.status).toBe(404);
      expect(res.headers.get("Cache-Control")).toBe(NOT_FOUND_CACHE);
      expect(await res.json()).toEqual({ error: "not found" });
    }
  });

  it("prerenders both kinds", async () => {
    expect(await searchParams()).toEqual([{ kind: "skills" }, { kind: "mcp" }]);
  });
});
