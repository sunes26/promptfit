// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { buildReport, runCollectors, weeklyReportSchema } from "../../../scripts/news-pipeline/runner";
import type { Candidate, Collector, CollectorDeps, HttpClient, Logger } from "../../../scripts/news-pipeline/types";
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
    const bad: Collector = { name: "bad", collect: () => { throw new Error("폭발"); } };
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
    const result = Object.freeze({ collector: "x", candidates: Object.freeze([cand()]), warnings: Object.freeze([]) });
    const c: Collector = { name: "x", collect: async () => result };
    await expect(runCollectors([c], PERIOD, deps)).resolves.toBeDefined();
  });
});

describe("buildReport", () => {
  it("중복 제거 -> 필터 -> 순위 -> 스키마 검증된 보고서", async () => {
    const dup1 = cand({ url: "https://e.com/a?utm_source=x", title: "dup1" });
    const dup2 = cand({ url: "https://e.com/a", title: "dup2" });
    const old = cand({ url: "https://e.com/old", publishedAt: "2026-01-01T00:00:00Z" });
    const keep = cand({ url: "https://e.com/b" });
    const bad: Collector = { name: "bad", collect: () => { throw new Error("x"); } };
    const output = await runCollectors([ok("s1", [dup1, old]), ok("s2", [dup2, keep]), bad], PERIOD, deps);
    const report = buildReport({ period: PERIOD, output, now: new Date(MID), topN: 10 });
    expect(weeklyReportSchema.safeParse(report).success).toBe(true);
    expect(report.weekKey).toBe("2026-W49");
    expect(report.totals).toEqual({ collected: 4, afterDedupe: 3, kept: 2, top: 2 });
    expect(report.dropped.duplicate).toBe(1);
    expect(report.dropped.out_of_period).toBe(1);
    expect(report.perSource.find((s) => s.collector === "bad")?.skipped).toBe("오류: x");
    expect(report.top.map((t) => t.rank)).toEqual([1, 2]);
  });
  it("topN 으로 개수를 제한한다", async () => {
    const cs = [1, 2, 3].map((i) => cand({ url: `https://e.com/${i}` }));
    const output = await runCollectors([ok("s", cs)], PERIOD, deps);
    expect(buildReport({ period: PERIOD, output, now: new Date(MID), topN: 2 }).top).toHaveLength(2);
  });
});
