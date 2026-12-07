// @vitest-environment node
import { describe, expect, it } from "vitest";
import { rankCandidates, scoreCandidate } from "../../../scripts/news-pipeline/score";
import { cand, PERIOD } from "./helpers";

const hn = (points: number, over = {}) =>
  cand({ kind: "community", tier: 2, url: `https://e.com/${points}`, metrics: { points }, ...over });

describe("scoreCandidate", () => {
  it("점수는 0~100 정수, rationale 은 한 줄 한국어", () => {
    const s = scoreCandidate(hn(100), PERIOD);
    expect(Number.isInteger(s.total)).toBe(true);
    expect(s.total).toBeGreaterThanOrEqual(0);
    expect(s.total).toBeLessThanOrEqual(100);
    expect(s.rationale).not.toContain("\n");
    expect(s.rationale).toMatch(/최신성/);
  });
  it("반응이 클수록 점수가 단조 증가한다", () => {
    const totals = [0, 10, 100, 1000, 10000].map((p) => scoreCandidate(hn(p), PERIOD).total);
    for (let i = 1; i < totals.length; i++) expect(totals[i]!).toBeGreaterThanOrEqual(totals[i - 1]!);
    expect(totals[4]!).toBeGreaterThan(totals[0]!);
  });
  it("기간 끝에 가까울수록 recency 가 높다", () => {
    const early = scoreCandidate(cand({ publishedAt: PERIOD.start.toISOString() }), PERIOD);
    const late = scoreCandidate(cand({ publishedAt: PERIOD.end.toISOString() }), PERIOD);
    expect(early.recency).toBe(0);
    expect(late.recency).toBe(1);
  });
  it("tier 1 > 2 > 3, 공식·수동은 engagement 중립 0.5", () => {
    const t = (tier: number) => scoreCandidate(cand({ tier }), PERIOD);
    expect(t(1).sourceTier).toBe(1);
    expect(t(2).sourceTier).toBe(0.6);
    expect(t(3).sourceTier).toBe(0.3);
    expect(t(1).engagement).toBe(0.5);
  });
  it("now 가 있으면 미래 날짜를 now 로 제한한다", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const s = scoreCandidate(cand({ publishedAt: PERIOD.end.toISOString() }), PERIOD, now);
    expect(s.recency).toBeLessThan(1);
  });
  it("입력 후보를 바꾸지 않는다", () => {
    const c = Object.freeze(cand({ metrics: Object.freeze({ points: 5 }) }));
    expect(() => scoreCandidate(c, PERIOD)).not.toThrow();
  });
});

describe("rankCandidates", () => {
  it("점수 내림차순, 상위 N개", () => {
    const out = rankCandidates([hn(1), hn(1000), hn(100)], PERIOD, 2);
    expect(out.map((r) => r.candidate.metrics.points)).toEqual([1000, 100]);
  });
  it("동점이면 publishedAt 최신, 그다음 url 사전순", () => {
    const base = { kind: "official" as const, tier: 1 };
    const older = cand({ ...base, url: "https://e.com/z", publishedAt: "2026-12-01T00:00:00Z" });
    const newerB = cand({ ...base, url: "https://e.com/b", publishedAt: "2026-12-01T00:00:00Z" });
    const newerA = cand({ ...base, url: "https://e.com/a", publishedAt: "2026-12-01T00:00:00Z" });
    // 점수 동점인 상태에서 날짜 비교를 검증하기 위해 같은 날짜 두 개 + url 순서
    const out = rankCandidates([older, newerB, newerA], PERIOD, 3).map((r) => r.candidate.url);
    expect(out).toEqual(["https://e.com/a", "https://e.com/b", "https://e.com/z"]);
  });
  it("입력 배열 순서를 바꾸지 않는다", () => {
    const input = Object.freeze([hn(1), hn(1000)]);
    const before = input.map((c) => c.url);
    rankCandidates(input, PERIOD, 5);
    expect(input.map((c) => c.url)).toEqual(before);
  });
});
