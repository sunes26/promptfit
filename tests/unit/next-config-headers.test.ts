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

describe("next.config headers(): HSTS", () => {
  it("sends one-year HSTS without includeSubDomains or preload", async () => {
    const rule = (await rules()).find((r) => r.source === "/:path*");
    const hsts = rule?.headers.find((h) => h.key === "Strict-Transport-Security");
    expect(hsts?.value).toBe("max-age=31536000");
  });
});

describe("next.config headers(): CSP report-only", () => {
  async function rootHeaders() {
    const rule = (await rules()).find((r) => r.source === "/:path*");
    return rule?.headers ?? [];
  }
  async function csp() {
    return (await rootHeaders()).find((h) => h.key === "Content-Security-Policy-Report-Only")?.value ?? "";
  }

  it("sends only the report-only header, never an enforcing one", async () => {
    const keys = (await rootHeaders()).map((h) => h.key);
    expect(keys).toContain("Content-Security-Policy-Report-Only");
    expect(keys).not.toContain("Content-Security-Policy");
  });

  it("keeps existing security headers", async () => {
    const keys = (await rootHeaders()).map((h) => h.key);
    for (const k of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options", "Permissions-Policy", "Strict-Transport-Security"]) {
      expect(keys).toContain(k);
    }
  });

  it("has no external reporting endpoint", async () => {
    const v = await csp();
    expect(v).not.toMatch(/report-uri|report-to/);
  });

  it("includes the key directives the code needs", async () => {
    const v = await csp();
    expect(v).toContain("default-src 'self'");
    expect(v).toContain("object-src 'none'");
    expect(v).toContain("base-uri 'self'");
    expect(v).toContain("form-action 'self'");
    expect(v).toContain("frame-ancestors 'self'");
    expect(v).toContain("https://*.supabase.co");
    expect(v).toContain("https://www.googletagmanager.com");
    expect(v).toContain("https://www.youtube-nocookie.com");
  });
});
