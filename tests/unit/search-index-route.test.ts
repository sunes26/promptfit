import { describe, expect, it } from "vitest";
import { GET } from "@/app/search-index.json/route";

describe("GET /search-index.json", () => {
  it("엣지에는 배포 때까지, 브라우저에는 짧게만 둔다(옛 JSON과 새 HTML이 섞이지 않게)", () => {
    const res = GET();
    expect(res.headers.get("Cache-Control")).toBe(
      "public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400",
    );
    expect(res.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
  });

  it("JSON 본문을 내려 준다", async () => {
    const body = await GET().text();
    expect(() => JSON.parse(body)).not.toThrow();
  });
});
