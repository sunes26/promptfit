import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

type Rule = { source: string; headers: { key: string; value: string }[] };

async function rules(): Promise<Rule[]> {
  const headers = (nextConfig as { headers?: () => Promise<Rule[]> }).headers;
  if (!headers) throw new Error("next.config has no headers()");
  return headers();
}

const ROOT_OG_CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";
const ITEM_OG_CACHE = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";

describe("next.config headers(): share image caching", () => {
  it.each([
    ["/opengraph-image", ROOT_OG_CACHE],
    ["/:kind(skills|mcp)/:slug/opengraph-image/:id", ITEM_OG_CACHE],
  ])("caches %s", async (source, value) => {
    const rule = (await rules()).find((r) => r.source === source);
    expect(rule?.headers).toEqual([{ key: "Cache-Control", value }]);
  });
});

describe("next.config headers(): brand icons", () => {
  it("caches /icons/* like the other static image folders", async () => {
    const all = await rules();
    const icons = all.find((r) => r.source === "/icons/:path*");
    const img = all.find((r) => r.source === "/img/:path*");
    expect(icons?.headers).toEqual(img?.headers);
  });
});

describe("next.config headers(): search index", () => {
  it("keeps /search-index.json out of search results", async () => {
    const rule = (await rules()).find((r) => r.source === "/search-index.json");
    expect(rule?.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
  });
});
