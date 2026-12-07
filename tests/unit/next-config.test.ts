import { describe, expect, it } from "vitest";
import config from "../../next.config";

type Rule = { source: string; headers: { key: string; value: string }[] };

async function rules(): Promise<Rule[]> {
  const fn = config.headers;
  if (!fn) throw new Error("headers()가 없어요");
  return (await fn()) as Rule[];
}

async function cacheControlOf(source: string): Promise<string | undefined> {
  const rule = (await rules()).find((r) => r.source === source);
  return rule?.headers.find((h) => h.key === "Cache-Control")?.value;
}

describe("next.config 캐시 헤더", () => {
  it("이미지는 하루 캐시 + 재검증 허용(파일명에 해시가 없어 immutable 아님)", async () => {
    for (const source of ["/img/:path*", "/images/:path*"]) {
      const value = await cacheControlOf(source);
      expect(value).toBe("public, max-age=86400, stale-while-revalidate=604800");
      expect(value).not.toContain("immutable");
    }
  });

  it("sitemap과 robots는 CDN에 하루 둔다", async () => {
    for (const source of ["/sitemap.xml", "/robots.txt"]) {
      expect(await cacheControlOf(source)).toBe(
        "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      );
    }
  });

  it("아이콘은 하루 캐시한다", async () => {
    for (const source of ["/icon.svg", "/favicon.ico"]) {
      expect(await cacheControlOf(source)).toBe("public, max-age=86400, stale-while-revalidate=604800");
    }
  });

  it("보안 헤더는 그대로 남는다", async () => {
    const all = (await rules()).find((r) => r.source === "/:path*");
    const keys = all?.headers.map((h) => h.key) ?? [];
    for (const k of ["X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options", "Permissions-Policy"]) {
      expect(keys).toContain(k);
    }
  });

  it("최적화한 이미지는 하루만 캐시한다(public 이미지 파일명에 해시가 없다)", () => {
    expect(config.images?.minimumCacheTTL).toBe(86400);
  });
});
