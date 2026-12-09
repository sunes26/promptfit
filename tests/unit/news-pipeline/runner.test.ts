// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { ImageProbe } from "../../../scripts/news-pipeline/media/probe-rules";
import {
  buildReport,
  buildReportWithImages,
  NO_MANUAL_WARNING,
  runCollectors,
  weeklyReportSchema,
} from "../../../scripts/news-pipeline/runner";
import type {
  Candidate,
  Collector,
  CollectorDeps,
  HttpClient,
  Logger,
} from "../../../scripts/news-pipeline/types";
import { cand, MID, PERIOD } from "./helpers";

const log: Logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
const http: HttpClient = { getText: async () => "", getJson: async () => ({}) };
const deps: CollectorDeps = { http, env: {}, now: () => new Date(MID), log };

const ok = (name: string, candidates: Candidate[]): Collector => ({
  name,
  collect: async () => ({ collector: name, candidates, warnings: [] }),
});

describe("runCollectors", () => {
  it("한 수집기가 throw 해도 나머지 결과는 유지된다", async () => {
    const bad: Collector = {
      name: "bad",
      collect: () => {
        throw new Error("폭발");
      },
    };
    const rejecting: Collector = { name: "rej", collect: () => Promise.reject(new Error("거절")) };
    const good = ok("good", [cand({ url: "https://e.com/g" })]);
    const out = await runCollectors([bad, good, rejecting], PERIOD, deps);
    expect(out.results.map((r) => r.collector)).toEqual(["bad", "good", "rej"]);
    expect(out.results[0]?.skipped).toBe("오류: 폭발");
    expect(out.results[2]?.skipped).toBe("오류: 거절");
    expect(out.all).toHaveLength(1);
  });
  it("시간 제한을 넘기면 해당 수집기만 건너뛴다", async () => {
    const slow: Collector = { name: "slow", collect: () => new Promise(() => undefined) };
    const out = await runCollectors([slow, ok("fast", [cand()])], PERIOD, deps, { timeoutMs: 20 });
    expect(out.results[0]?.skipped).toMatch(/시간 초과/);
    expect(out.all).toHaveLength(1);
  });
  it("형식이 틀린 후보는 걸러내고 경고한다", async () => {
    const broken = { ...cand(), url: "not-a-url" } as Candidate;
    const out = await runCollectors([ok("c", [cand(), broken])], PERIOD, deps);
    expect(out.all).toHaveLength(1);
    expect(out.results[0]?.warnings.join()).toMatch(/1건 제외/);
  });
  it("수집기가 돌려준 결과 객체를 바꾸지 않는다", async () => {
    const result = Object.freeze({
      collector: "x",
      candidates: Object.freeze([cand()]),
      warnings: Object.freeze([]),
    });
    const c: Collector = { name: "x", collect: async () => result };
    await expect(runCollectors([c], PERIOD, deps)).resolves.toBeDefined();
  });
});

describe("buildReport", () => {
  it("중복 제거 -> 필터 -> 분석 -> 스키마 검증된 보고서(전체 candidates + shortlist)", async () => {
    const dup1 = cand({ url: "https://e.com/a?utm_source=x", title: "dup1" });
    const dup2 = cand({ url: "https://e.com/a", title: "dup2" });
    const old = cand({ url: "https://e.com/old", publishedAt: "2026-01-01T00:00:00Z" });
    const keep = cand({ url: "https://e.com/b" });
    const bad: Collector = {
      name: "bad",
      collect: () => {
        throw new Error("x");
      },
    };
    const output = await runCollectors([ok("s1", [dup1, old]), ok("s2", [dup2, keep]), bad], PERIOD, deps);
    const report = buildReport({ period: PERIOD, output, now: new Date(MID) });
    expect(weeklyReportSchema.safeParse(report).success).toBe(true);
    expect(report.weekKey).toBe("2026-W49");
    expect(report.totals).toMatchObject({
      collected: 4,
      afterDedupe: 3,
      kept: 2,
      candidates: 2,
      folded: 0,
      manual: 0,
    });
    expect(report.dropped.duplicate).toBe(1);
    expect(report.dropped.out_of_period).toBe(1);
    expect(report.perSource.find((s) => s.collector === "bad")?.skipped).toBe("오류: x");
    expect(report.candidates.map((t) => t.rank)).toEqual([1, 2]);
    expect(report.candidates[0]?.score.rationale).toMatch(/신기술/);
  });
  it("전체 후보를 저장하고(상위 N으로 자르지 않음) shortlist는 카테고리별 상한을 따른다", async () => {
    const cs = Array.from({ length: 12 }, (_, i) =>
      cand({
        url: `https://e.com/${i}`,
        title: `Open source library ${i}`,
        kind: "code",
        tier: 3,
        metrics: { stars: 500 + i },
      }),
    );
    const output = await runCollectors([ok("s", cs)], PERIOD, deps);
    const report = buildReport({ period: PERIOD, output, now: new Date(MID), perCategory: 3 });
    expect(report.candidates).toHaveLength(12);
    expect(report.perCategory).toBe(3);
    const perGroup = report.shortlist.filter((r) => !r.isNewTech && !r.manual).length;
    expect(report.shortlist.length).toBeLessThanOrEqual(12);
    expect(perGroup).toBeLessThanOrEqual(3 + report.shortlist.filter((r) => r.isNewTech).length);
  });
  it("수동 제출이 0건이면 경고, 있으면 경고 없음", async () => {
    const none = buildReport({
      period: PERIOD,
      output: await runCollectors([ok("s", [cand()])], PERIOD, deps),
      now: new Date(MID),
    });
    expect(none.warnings).toEqual([NO_MANUAL_WARNING]);
    const m = cand({ kind: "manual", url: "https://e.com/m", title: "수동" });
    const some = buildReport({
      period: PERIOD,
      output: await runCollectors([ok("s", [m])], PERIOD, deps),
      now: new Date(MID),
    });
    expect(some.warnings).toEqual([]);
    expect(some.totals.manual).toBe(1);
    expect(some.shortlist.map((r) => r.candidate.url)).toContain("https://e.com/m");
  });
  it("같은 URL의 커뮤니티 글은 공식 글에 접히고 --prev URL은 감점된다", async () => {
    const official = cand({ url: "https://e.com/x", title: "Introducing Foo 2", source: "Blog" });
    const post = cand({
      url: "https://e.com/x",
      kind: "community",
      tier: 3,
      source: "hackernews",
      title: "Foo",
      metrics: { points: 300, comments: 50 },
    });
    const output = await runCollectors([ok("s", [official, post])], PERIOD, deps);
    const report = buildReport({
      period: PERIOD,
      output,
      now: new Date(MID),
      previousUrls: ["https://e.com/x"],
    });
    expect(report.totals).toMatchObject({ afterDedupe: 2, candidates: 1, folded: 1 });
    expect(report.candidates[0]?.clusterSize).toBe(2);
    expect(report.candidates[0]?.score.penalties.map((p) => p.type)).toEqual(["prev-week"]);
  });
});

describe("buildReportWithImages (이미지 하드 필터)", () => {
  const found: ImageProbe = { status: "found", urls: ["https://i.test/a.jpg"], reason: "이미지 후보 1개" };
  const none: ImageProbe = { status: "none", urls: [], reason: "og:image 등 이미지 후보 없음" };
  const errored: ImageProbe = { status: "error", urls: [], reason: "HTTP 503" };
  /** 수동 제출은 점수와 무관하게 후보 목록 입력이 된다 */
  const hot = (n: string, over: Partial<Candidate> = {}): Candidate =>
    cand({
      kind: "manual",
      url: `https://e.com/${n}`,
      title: `Introducing ${n} 2`,
      source: `Src ${n}`,
      ...over,
    });

  async function run(cs: Candidate[]) {
    return runCollectors([ok("s", cs)], PERIOD, deps);
  }

  it("탐지는 shortlist 입력 후보에만 하고, none·error는 제외 목록으로 보낸다", async () => {
    const a = hot("a");
    const b = hot("b");
    const c = hot("c");
    const low = cand({ url: "https://e.com/low", title: "plain news", kind: "official", tier: 3 });
    const output = await run([a, b, c, low]);
    const seen: string[] = [];
    const probes = new Map([
      [a.url, found],
      [b.url, none],
      [c.url, errored],
    ]);
    const report = await buildReportWithImages({
      period: PERIOD,
      output,
      now: new Date(MID),
      imageProbe: {
        mode: "live",
        run: async (cs) => {
          seen.push(...cs.map((x) => x.url));
          return probes;
        },
      },
    });
    expect(weeklyReportSchema.safeParse(report).success).toBe(true);
    expect(seen).not.toContain(low.url);
    expect(report.imageFilter).toBe("on");
    // 수동 제출 c는 error(페이지를 못 열음)만으로 빼지 않고 error 상태로 남긴다
    expect(report.shortlist.map((r) => r.candidate.url)).toEqual([a.url, c.url]);
    expect(report.shortlist[0]?.imageProbe).toEqual(found);
    expect(report.shortlist[1]?.imageProbe?.status).toBe("error");
    expect(report.excludedForImage.map((e) => [e.url, e.reason])).toEqual([[b.url, "no-image"]]);
    expect(report.totals.shortlist).toBe(2);
    expect(report.candidates.length).toBe(4);
  });

  it("important 수동 제출은 이미지가 없어도 남고 chrome-mcp 안내 경고가 붙는다", async () => {
    const m = cand({
      kind: "manual",
      url: "https://e.com/m",
      title: "중요한 수동 소식",
      important: true,
      importantReason: "정책 발표",
    });
    const output = await run([m]);
    const report = await buildReportWithImages({
      period: PERIOD,
      output,
      now: new Date(MID),
      imageProbe: { mode: "live", run: async () => new Map([[m.url, none]]) },
    });
    expect(report.shortlist).toHaveLength(1);
    expect(report.shortlist[0]?.needsImageSearch).toBe(true);
    const warning = report.warnings.find((w) => /chrome-mcp/.test(w));
    expect(warning).toMatch(/imageUrl/);
    expect(warning).toContain("중요한 수동 소식");
    expect(report.excludedForImage).toEqual([]);
  });

  it("imageProbe가 없으면(--no-image-filter) 필터하지 않고 imageFilter는 off", async () => {
    const output = await run([hot("a"), hot("b")]);
    const withFilter = await buildReportWithImages({ period: PERIOD, output, now: new Date(MID) });
    expect(withFilter.imageFilter).toBe("off");
    expect(withFilter.excludedForImage).toEqual([]);
    expect(withFilter.shortlist.every((r) => r.imageProbe === undefined)).toBe(true);
    expect(withFilter.shortlist).toEqual(
      buildReport({ period: PERIOD, output, now: new Date(MID) }).shortlist,
    );
  });

  it("dry-run 모드 표시", async () => {
    const a = hot("a");
    const report = await buildReportWithImages({
      period: PERIOD,
      output: await run([a]),
      now: new Date(MID),
      imageProbe: {
        mode: "dry-run",
        run: async () =>
          new Map([[a.url, { status: "found" as const, urls: [], reason: "dry-run-skipped" }]]),
      },
    });
    expect(report.imageFilter).toBe("dry-run");
    expect(report.shortlist[0]?.imageProbe?.reason).toBe("dry-run-skipped");
  });

  it("옛 보고서(excludedForImage·imageFilter 없음)도 스키마를 통과한다", async () => {
    const report = buildReport({ period: PERIOD, output: await run([hot("a")]), now: new Date(MID) });
    const old: Record<string, unknown> = { ...report };
    delete old.excludedForImage;
    delete old.imageFilter;
    const parsed = weeklyReportSchema.safeParse(old);
    expect(parsed.success).toBe(true);
  });

  it("같은 사건에 접힌 수동 제출의 important·imageUrl·imageSource가 대표 후보로 옮겨진다", async () => {
    const official = hot("x", { url: "https://e.com/x", kind: "official" });
    const manual = cand({
      kind: "manual",
      tier: 3,
      url: "https://e.com/x",
      source: "manual",
      title: "Introducing x 2 (수동)",
      important: true,
      importantReason: "중요",
      imageUrl: "https://img.test/x.png",
      imageSource: "보도자료",
    });
    const report = buildReport({ period: PERIOD, output: await run([official, manual]), now: new Date(MID) });
    expect(report.candidates).toHaveLength(1);
    expect(report.candidates[0]?.candidate).toMatchObject({
      important: true,
      importantReason: "중요",
      imageUrl: "https://img.test/x.png",
      imageSource: "보도자료",
    });
  });

  it("video-only 후보는 제외하지 않고 남기며 영상만 있음 경고를 한 번 낸다(중요 표시 경고와 겹치지 않음)", async () => {
    const a = hot("a");
    const b = hot("b");
    const videoOnly = { status: "video-only" as const, urls: [], videoUrls: ["https://v.test/c.mp4"], reason: "영상 1개" };
    const report = await buildReportWithImages({
      period: PERIOD,
      output: await run([a, b]),
      now: new Date(MID),
      imageProbe: { mode: "live", run: async () => new Map([[a.url, videoOnly], [b.url, found]]) },
    });
    expect(weeklyReportSchema.safeParse(report).success).toBe(true);
    expect(report.excludedForImage).toEqual([]);
    expect(report.shortlist.find((r) => r.candidate.url === a.url)?.imageProbe).toEqual(videoOnly);
    expect(report.shortlist.find((r) => r.candidate.url === a.url)?.needsImageSearch).toBe(true);
    const videoWarnings = report.warnings.filter((w) => /영상만 있음/.test(w));
    expect(videoWarnings).toHaveLength(1);
    expect(videoWarnings[0]).toMatch(/1건/);
    expect(videoWarnings[0]).toMatch(/캡처/);
    expect(videoWarnings[0]).toMatch(/imageUrl/);
    expect(report.warnings.some((w) => /chrome-mcp/.test(w))).toBe(false);
  });
});
