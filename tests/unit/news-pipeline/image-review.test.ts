// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderImageReview } from "../../../scripts/news-pipeline/image-review";
import type { ImageProbe } from "../../../scripts/news-pipeline/media/probe-rules";
import { buildReportWithImages, runCollectors, weeklyReportSchema, type WeeklyReport } from "../../../scripts/news-pipeline/runner";
import type { Candidate, Collector, CollectorDeps } from "../../../scripts/news-pipeline/types";
import { cand, MID, PERIOD } from "./helpers";

const deps: CollectorDeps = {
  http: { getText: async () => "", getJson: async () => ({}) },
  env: {},
  now: () => new Date(MID),
  log: { info: () => undefined, warn: () => undefined, error: () => undefined },
};

const manual = (n: string, over: Partial<Candidate> = {}): Candidate =>
  cand({ kind: "manual", url: `https://news.test/${n}`, title: `소식 ${n}`, ...over });

async function makeReport(cands: Candidate[], probes: Record<string, ImageProbe>): Promise<WeeklyReport> {
  const collector: Collector = { name: "s", collect: async () => ({ collector: "s", candidates: cands, warnings: [] }) };
  const output = await runCollectors([collector], PERIOD, deps);
  const report = await buildReportWithImages({
    period: PERIOD,
    output,
    now: new Date(MID),
    imageProbe: { mode: "live", run: async () => new Map(Object.entries(probes)) },
  });
  return weeklyReportSchema.parse(report);
}

const found = (...urls: string[]): ImageProbe => ({ status: "found", urls, reason: `이미지 후보 ${urls.length}개` });
const videoOnly: ImageProbe = { status: "video-only", urls: [], videoUrls: ["https://v.test/clip.mp4"], reason: "이미지 후보 없음, 영상 1개" };
const count = (html: string, re: RegExp): number => (html.match(re) ?? []).length;

describe("renderImageReview", () => {
  it("자체 완결 HTML: 스크립트 없음, 인라인 CSS, 주차·생성 정보, 7.2 판정 기준 한 줄", async () => {
    const a = manual("a");
    const html = renderImageReview(await makeReport([a], { [a.url]: found("https://i.test/a.jpg") }));
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).not.toMatch(/<script/i);
    expect(html).toContain("<style>");
    expect(html).not.toMatch(/<link\b/i);
    expect(html).toContain("2026-W49");
    expect(html).toContain(MID);
    expect(html).toMatch(/차트.*제품 화면.*시연.*관련 사진.*OK/);
    expect(html).toMatch(/제목 표지.*로고.*그라데이션.*스톡.*템플릿.*NG/);
  });

  it("found 후보: 순위·점수·제목·출처·카테고리·수동 뱃지·status와 원본 hotlink 이미지, 원문 링크", async () => {
    const a = manual("a", { source: "Acme Blog" });
    const report = await makeReport([a], { [a.url]: found("https://i.test/a.jpg?w=1&h=2") });
    const html = renderImageReview(report);
    const row = report.shortlist[0];
    expect(html).toContain("소식 a");
    expect(html).toContain("Acme Blog");
    expect(html).toContain(`#${row?.rank}`);
    expect(html).toContain(String(row?.score.total));
    expect(html).toContain("수동");
    expect(html).toContain("found");
    expect(html).toContain('<img loading="lazy" referrerpolicy="no-referrer" src="https://i.test/a.jpg?w=1&amp;h=2"');
    expect(html).toContain('href="https://news.test/a"');
    expect(html).not.toContain("이미지 찾기 필요");
  });

  it("video-only 후보: img 없이 videoUrls를 링크로, 이미지 찾기 필요를 강조", async () => {
    const m = manual("muse");
    const html = renderImageReview(await makeReport([m], { [m.url]: videoOnly }));
    expect(html).toContain("video-only");
    expect(html).toContain('<a href="https://v.test/clip.mp4"');
    expect(html).not.toContain("<img");
    expect(html).toContain("이미지 찾기 필요");
    expect(html).toContain("needs-image");
    expect(html).toContain("영상 한 장면");
  });

  it("중요 표시로 이미지 없이 남은 후보도 이미지 찾기 필요로 강조", async () => {
    const m = manual("vip", { important: true });
    const html = renderImageReview(await makeReport([m], { [m.url]: { status: "none", urls: [], reason: "후보 없음" } }));
    expect(html).toContain("이미지 찾기 필요");
    expect(html).toContain("후보 없음");
  });

  it("제외 목록: 순위·제목·사유·상세·원문 링크를 표로", async () => {
    const a = manual("ok");
    const b = manual("gone", { title: "제외된 소식" });
    const html = renderImageReview(
      await makeReport([a, b], { [a.url]: found("https://i.test/a.jpg"), [b.url]: { status: "none", urls: [], reason: "og:image 없음" } }),
    );
    expect(html).toContain("<table");
    expect(html).toContain("제외된 소식");
    expect(html).toContain("no-image");
    expect(html).toContain("og:image 없음");
    expect(html).toContain('href="https://news.test/gone"');
  });

  it("제목·출처·사유의 HTML과 따옴표를 이스케이프한다", async () => {
    const a = manual("x", { title: `<script>alert("x")</script> & 'q'`, source: `"><img src=x onerror=alert(1)>` });
    const html = renderImageReview(await makeReport([a], { [a.url]: { status: "error", urls: [], reason: `<b>503</b>` } }));
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>503</b>");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;q&#39;");
    expect(html).toContain("&lt;b&gt;503&lt;/b&gt;");
  });

  it("http/https가 아닌 URL은 이미지·영상·원문 어디에도 표시하지 않는다", async () => {
    const a = manual("bad");
    const report = await makeReport([a], { [a.url]: found("https://i.test/ok.png") });
    const hostile: WeeklyReport = {
      ...report,
      shortlist: report.shortlist.map((r) => ({
        ...r,
        candidate: { ...r.candidate, url: "javascript:alert(1)" },
        imageProbe: {
          status: "found",
          reason: "r",
          urls: ["javascript:alert(1)", "data:image/png;base64,AAAA", "ftp://f.test/a.png", "file:///c:/a.png", "//x.test/a.png", "https://i.test/ok.png", `https://i.test/q.png?a="onerror="alert(1)`],
          videoUrls: ["javascript:alert(2)", "https://v.test/ok.mp4"],
        },
      })),
      excludedForImage: [{ rank: 9, title: "t", url: "data:text/html,<b>", reason: "no-image" }],
    };
    const html = renderImageReview(hostile);
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toContain("data:image");
    expect(html).not.toContain("data:text");
    expect(html).not.toContain("ftp://");
    expect(html).not.toContain("file:///");
    expect(html).not.toContain('src="//x.test');
    expect(html).not.toMatch(/"\s*onerror=/);
    expect(html).toContain('src="https://i.test/ok.png"');
    expect(html).toContain('<a href="https://v.test/ok.mp4"');
    expect(count(html, /<img /g)).toBe(2);
  });

  it("후보 한 개당 이미지는 최대 5개까지만 보여 준다", async () => {
    const a = manual("many");
    const urls = Array.from({ length: 8 }, (_, i) => `https://i.test/${i}.jpg`);
    const report = await makeReport([a], { [a.url]: found("https://i.test/seed.jpg") });
    const wide: WeeklyReport = { ...report, shortlist: report.shortlist.map((r) => ({ ...r, imageProbe: found(...urls) })) };
    const html = renderImageReview(wide);
    expect(count(html, /<img /g)).toBe(5);
    expect(html).toContain("https://i.test/4.jpg");
    expect(html).not.toContain("https://i.test/5.jpg");
  });

  it("빈 shortlist·빈 제외 목록도 안전하게 렌더한다", async () => {
    const report = await makeReport([], {});
    const html = renderImageReview(report);
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain("후보가 없습니다");
    expect(html).toContain("제외된 후보 없음");
    expect(count(html, /<img /g)).toBe(0);
  });

  it("입력 보고서를 바꾸지 않는다", async () => {
    const a = manual("a");
    const report = Object.freeze(await makeReport([a], { [a.url]: found("https://i.test/a.jpg") }));
    expect(() => renderImageReview(report)).not.toThrow();
  });
});
