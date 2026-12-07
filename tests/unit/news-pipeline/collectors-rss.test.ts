// @vitest-environment node
import { describe, expect, it } from "vitest";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createRssCollector } from "../../../scripts/news-pipeline/collectors/rss";
import { loadSources } from "../../../scripts/news-pipeline/collectors/sources";
import { createFixtureHttp } from "../../../scripts/news-pipeline/fixtures/fixture-http";
import { PERIOD_W49, fakeHttp, fixture, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function sourcesFile(sources: unknown[]): string {
  const dir = mkdtempSync(join(tmpdir(), "np-src-"));
  const path = join(dir, "sources.json");
  writeFileSync(path, JSON.stringify({ version: 1, sources }));
  return path;
}
const src = (name: string, url: string, extra: object = {}) => ({
  name, url, tier: 1, kind: "official", language: "en", enabled: true, ...extra,
});
const render = (tpl: string, name: string) => fixture(tpl).replaceAll("{{SOURCE}}", name).replaceAll("{{SLUG}}", "s");

describe("rssCollector", () => {
  it("RSS 2.0 픽스처를 파싱하고 기간 밖 항목을 거른다", async () => {
    const path = sourcesFile([src("Alpha", "https://a.test/rss", { tier: 2, language: "ko" })]);
    const http = fakeHttp(() => render("rss-sample.xml", "Alpha"));
    const r = await createRssCollector(path).collect(PERIOD_W49, makeDeps(http));
    expect(r.candidates).toHaveLength(2);
    const first = r.candidates[0];
    expect(first).toMatchObject({
      source: "Alpha", kind: "official", tier: 2, language: "ko", author: "Research Team",
      url: "https://example.com/s/new-model?utm_source=rss", publishedAt: "2026-12-01T09:00:00.000Z",
    });
    expect(first.summaryRaw).toBe("We are releasing a new model & tools for everyone.");
    expect(r.candidates[1].author).toBeNull();
    expect(r.candidates[1].url).toBe("https://example.com/s/safety-update");
    expect(r.candidates.some((c) => c.title.includes("Older"))).toBe(false);
  });

  it("Atom 픽스처를 파싱한다(alternate 링크, author.name, 태그 제거)", async () => {
    const path = sourcesFile([src("Beta", "https://b.test/atom")]);
    const http = fakeHttp(() => render("atom-sample.xml", "Beta"));
    const r = await createRssCollector(path).collect(PERIOD_W49, makeDeps(http));
    expect(r.candidates).toHaveLength(1);
    expect(r.candidates[0]).toMatchObject({
      title: "Beta: Faster inference with new kernels",
      url: "https://example.com/s/faster-inference",
      author: "Jane Doe",
      publishedAt: "2026-12-04T09:49:23.000Z",
    });
    expect(r.candidates[0].summaryRaw).toBe("Speed up inference on GPUs. The post walks through the new kernels.");
  });

  it("요약을 600자로 자른다", async () => {
    const long = "가".repeat(1000);
    const xml = `<rss version="2.0"><channel><item><title>T</title><link>https://x.test/a</link><description>${long}</description><pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate></item></channel></rss>`;
    const r = await createRssCollector(sourcesFile([src("L", "https://l.test/rss")])).collect(PERIOD_W49, makeDeps(fakeHttp(() => xml)));
    expect(Array.from(r.candidates[0].summaryRaw)).toHaveLength(600);
  });

  it("author가 여러 개(배열)이거나 객체여도 첫 이름을 쓴다", async () => {
    const xml = '<rss version="2.0"><channel><item><title>T</title><link>https://x.test/a</link><author>A. Kim</author><author>B. Lee</author><pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate></item></channel></rss>';
    const r = await createRssCollector(sourcesFile([src("M", "https://m.test/rss")])).collect(PERIOD_W49, makeDeps(fakeHttp(() => xml)));
    expect(r.warnings).toEqual([]);
    expect(r.candidates[0].author).toBe("A. Kim");
  });

  it("한 소스가 http 에러여도 나머지 결과를 유지하고 warnings에 남긴다", async () => {
    const path = sourcesFile([src("Bad", "https://bad.test/rss"), src("Good", "https://good.test/rss")]);
    const http = fakeHttp((url) => {
      if (url.includes("bad.test")) throw new Error("HTTP 500");
      return render("rss-sample.xml", "Good");
    });
    const deps = makeDeps(http);
    const r = await createRssCollector(path).collect(PERIOD_W49, deps);
    expect(r.candidates).toHaveLength(2);
    expect(r.warnings.some((w) => w.includes("Bad") && w.includes("HTTP 500"))).toBe(true);
    expect(http.requests.map((q) => q.url)).toEqual(["https://bad.test/rss", "https://good.test/rss"]);
  });

  it("HTML 응답·날짜 없음·링크 없음 항목은 건너뛰고 warnings에 사유를 적는다", async () => {
    const html = "<!DOCTYPE html><html><body>nope</body></html>";
    const mixed =
      '<rss version="2.0"><channel>' +
      "<item><title>no date</title><link>https://x.test/1</link></item>" +
      "<item><title>no link</title><pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate></item>" +
      "<item><title>ok</title><link>https://x.test/3</link><pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate></item>" +
      "</channel></rss>";
    const path = sourcesFile([src("Html", "https://h.test/x"), src("Mixed", "https://m.test/x")]);
    const http = fakeHttp((url) => (url.includes("h.test") ? html : mixed));
    const r = await createRssCollector(path).collect(PERIOD_W49, makeDeps(http));
    expect(r.candidates.map((c) => c.title)).toEqual(["ok"]);
    expect(r.warnings.filter((w) => w.startsWith("Html"))).toHaveLength(1);
    expect(r.warnings.filter((w) => w.startsWith("Mixed"))).toHaveLength(2);
  });

  it("enabled:false 소스는 요청하지 않고, 잘못된 소스 항목은 경고만 남긴다", async () => {
    const path = sourcesFile([src("Off", "https://off.test/rss", { enabled: false }), { name: "broken" }, src("On", "https://on.test/rss")]);
    const http = fakeHttp(() => render("rss-sample.xml", "On"));
    const r = await createRssCollector(path).collect(PERIOD_W49, makeDeps(http));
    expect(http.requests).toHaveLength(1);
    expect(r.warnings.some((w) => w.includes("sources.json[1]"))).toBe(true);
    expect(r.candidates).toHaveLength(2);
  });

  it("sources.json이 없으면 throw하지 않고 경고를 돌려준다", async () => {
    const r = await createRssCollector(join(tmpdir(), "np-missing", "sources.json")).collect(PERIOD_W49, makeDeps(fakeHttp(() => "")));
    expect(r.candidates).toEqual([]);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it("실제 sources.json + 픽스처 HTTP: 활성 소스마다 서로 다른 제목, 모두 candidateSchema 통과", async () => {
    const enabled = loadSources().sources.filter((s) => s.enabled);
    expect(enabled.length).toBeGreaterThan(3);
    const r = await createRssCollector().collect(PERIOD_W49, makeDeps(createFixtureHttp()));
    expect(r.warnings).toEqual([]);
    const titles = r.candidates.map((c) => c.title);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(r.candidates.map((c) => c.source)).size).toBe(enabled.length);
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("입력(period)을 변경하지 않는다", async () => {
    const before = JSON.stringify(PERIOD_W49);
    await createRssCollector(sourcesFile([src("A", "https://a.test/rss")])).collect(PERIOD_W49, makeDeps(fakeHttp(() => render("rss-sample.xml", "A"))));
    expect(JSON.stringify(PERIOD_W49)).toBe(before);
  });
});
