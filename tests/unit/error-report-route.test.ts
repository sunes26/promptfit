// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/error-reports/route";
import { resetRateLimit } from "@/lib/rate-limit";
import { clearSavedErrorReports, getSavedErrorReports, sanitizeReportText } from "@/lib/error-report";

function post(body: unknown, ip = "203.0.113.9"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/error-reports", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const valid = {
  path: "/guides/chatgpt/getting-started",
  lastVerified: "2026-05-01",
  category: "price",
  text: "무료 한도가 글과 다르게 나와요",
};

beforeEach(() => {
  resetRateLimit();
  clearSavedErrorReports();
});

describe("POST /api/error-reports", () => {
  it("정상 제보는 202 와 success 만 돌려주고 저장한다", async () => {
    const res = await post(valid);
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ success: true });
    const saved = getSavedErrorReports();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ path: valid.path, category: "price", text: valid.text });
    expect(JSON.stringify(saved)).not.toContain("203.0.113.9");
  });

  it("깨진 JSON 과 알 수 없는 분류는 400, 입력을 되돌려 주지 않는다", async () => {
    expect((await post("{oops")).status).toBe(400);
    const res = await post({ ...valid, category: "<script>x</script>" });
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).not.toContain("script");
  });

  it("짧은 글, 500자 초과, 이상한 경로는 400", async () => {
    expect((await post({ ...valid, text: "틀려" })).status).toBe(400);
    expect((await post({ ...valid, text: "가".repeat(501) })).status).toBe(400);
    expect((await post({ ...valid, path: "https://evil.example/x" })).status).toBe(400);
    expect((await post({ ...valid, lastVerified: "어제" })).status).toBe(400);
  });

  it("숨은 칸이 차 있으면 성공처럼 답하고 저장하지 않는다", async () => {
    const res = await post({ ...valid, website: "http://spam.example" });
    expect(res.status).toBe(202);
    expect(getSavedErrorReports()).toHaveLength(0);
  });

  it("같은 IP 는 한 시간에 5번까지, 6번째는 429", async () => {
    for (let i = 0; i < 5; i += 1) expect((await post(valid)).status).toBe(202);
    const blocked = await post(valid);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    expect((await post(valid, "198.51.100.4")).status).toBe(202);
  });

  it("링크는 앞의 2개만 남긴다", async () => {
    const text = "https://a.example 와 https://b.example 그리고 https://c.example 를 보세요";
    await post({ ...valid, text });
    const saved = getSavedErrorReports()[0]?.text ?? "";
    expect(saved).toContain("https://a.example");
    expect(saved).toContain("https://b.example");
    expect(saved).not.toContain("c.example");
    expect(sanitizeReportText("a\u0000b")).toBe("ab");
  });
});
