// @vitest-environment node
import { describe, expect, it } from "vitest";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createHackerNewsCollector, isAiTitle } from "../../../scripts/news-pipeline/collectors/hackernews";
import { PERIOD_W49, fakeHttp, fixture, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";

const body = JSON.parse(fixture("hn-algolia.json")) as unknown;

describe("isAiTitle", () => {
  it("단어 경계로 AI 단어를 판별한다", () => {
    expect(isAiTitle("Claude Code is great")).toBe(true);
    expect(isAiTitle("Show HN: an AI-powered editor")).toBe(true);
    expect(isAiTitle("Ask HN: Using MCP servers?")).toBe(true);
    expect(isAiTitle("He said the rules changed")).toBe(false);
    expect(isAiTitle("Maintaining a train timetable")).toBe(false);
  });
});

describe("hackerNewsCollector", () => {
  it("픽스처에서 후보를 만들고 점수·댓글 metrics, kind·tier 고정", async () => {
    const http = fakeHttp(() => body);
    const r = await createHackerNewsCollector({ keywords: ["AI"] }).collect(PERIOD_W49, makeDeps(http));
    expect(r.candidates.length).toBeGreaterThanOrEqual(2);
    const ask = r.candidates.find((c) => c.title.startsWith("Ask HN"));
    expect(ask).toMatchObject({
      url: "https://news.ycombinator.com/item?id=50700001",
      kind: "community", tier: 3, source: "hackernews",
      metrics: { points: 210, comments: 120 },
      summaryRaw: "Curious how teams use agents & LLMs.",
    });
    expect(r.candidates.some((c) => c.title.includes("said"))).toBe(false);
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("쿼리에 기간·최소 점수·키워드가 반영되고 키워드 간 중복은 objectID로 제거", async () => {
    const http = fakeHttp(() => body);
    const r = await createHackerNewsCollector({ keywords: ["AI", "LLM"], minPoints: 70 }).collect(PERIOD_W49, makeDeps(http));
    expect(http.requests).toHaveLength(2);
    const q = new URL(http.requests[0].url);
    expect(q.hostname).toBe("hn.algolia.com");
    expect(q.searchParams.get("numericFilters")).toBe("created_at_i>=1795791600,created_at_i<=1796396399,points>=70");
    expect(q.searchParams.get("query")).toBe("AI");
    const ids = r.candidates.map((c) => c.url);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("스키마 위반 항목은 건너뛰고 warnings, 전체는 계속", async () => {
    const bad = { hits: [{ objectID: 5 }, { objectID: "1", title: "OpenAI ships GPT", url: "https://x.test/a", created_at_i: 1796100000, points: 60, num_comments: 3 }] };
    const r = await createHackerNewsCollector({ keywords: ["AI"] }).collect(PERIOD_W49, makeDeps(fakeHttp(() => bad)));
    expect(r.candidates).toHaveLength(1);
    expect(r.warnings.some((w) => w.includes("[0]"))).toBe(true);
  });

  it("응답 전체가 잘못되었거나 http 에러여도 throw하지 않고 다음 키워드 진행", async () => {
    let n = 0;
    const http = fakeHttp(() => {
      n += 1;
      if (n === 1) throw new Error("HTTP 503");
      if (n === 2) return { nope: true };
      return body;
    });
    const r = await createHackerNewsCollector({ keywords: ["a", "b", "c"] }).collect(PERIOD_W49, makeDeps(http));
    expect(r.warnings).toHaveLength(2);
    expect(r.candidates.length).toBeGreaterThan(0);
  });
});
