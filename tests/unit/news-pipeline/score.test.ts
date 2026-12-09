// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyCompanyConcentration, analyzeCandidates } from "../../../scripts/news-pipeline/analyze";
import { classify } from "../../../scripts/news-pipeline/classify";
import {
  crossMentionsOf,
  engagementOf,
  PENALTY_POINTS,
  relevanceOf,
  scoreCandidate,
  type Score,
  type ScoreInput,
} from "../../../scripts/news-pipeline/score";
import { defaultRules } from "../../../scripts/news-pipeline/rules";
import { computeSignals } from "../../../scripts/news-pipeline/signals";
import type { Candidate } from "../../../scripts/news-pipeline/types";
import { cand, PERIOD } from "./helpers";

function input(c: Candidate, over: Partial<ScoreInput> = {}): ScoreInput {
  const classification = classify(c);
  const independentSources = over.independentSources ?? 1;
  const hnMaxPoints = over.hnMaxPoints ?? 0;
  return {
    candidate: c,
    classification,
    signals: computeSignals(c, classification, { independentSources, hnMaxPoints }, PERIOD),
    metrics: c.metrics,
    independentSources,
    hnMaxPoints,
    previousDuplicate: false,
    ...over,
  };
}
const score = (c: Candidate, over: Partial<ScoreInput> = {}): Score => scoreCandidate(input(c, over), PERIOD);

describe("engagementOf / crossMentionsOf", () => {
  it("지표가 없으면 null(0.5 중립을 넣지 않는다), 있으면 단조 증가", () => {
    expect(engagementOf({})).toBeNull();
    expect(engagementOf({ points: 0 })).toBe(0);
    const v = [10, 100, 1000].map((p) => engagementOf({ points: p }) as number);
    expect(v[0]).toBeLessThan(v[1]!);
    expect(v[1]).toBeLessThan(v[2]!);
    expect(engagementOf({ stars: 5000 })).toBe(1);
  });
  it("교차 언급: 1곳 0, 2곳 0.5, 3곳 0.8, 4곳 이상 1.0", () => {
    expect([1, 2, 3, 4, 9].map((n) => crossMentionsOf(n, 0))).toEqual([0, 0.5, 0.8, 1, 1]);
  });
  it("묶음의 HN이 200점 이상이면 한 단계 올림(단독 HN글은 해당 없음)", () => {
    expect(crossMentionsOf(2, 200)).toBe(0.8);
    expect(crossMentionsOf(3, 400)).toBe(1);
    expect(crossMentionsOf(4, 400)).toBe(1);
    expect(crossMentionsOf(1, 900)).toBe(0);
    expect(crossMentionsOf(2, 199)).toBe(0.5);
  });
});

describe("독자 관련성(5.6)", () => {
  const rel = (c: Candidate) => relevanceOf(c, classify(c), defaultRules()).value;
  it("기본 0.3, 키워드마다 가산, 1.0 상한", () => {
    expect(rel(cand({ title: "plain" }))).toBe(0.3);
    expect(rel(cand({ title: "ChatGPT is free for everyone in Korea" }))).toBe(0.7);
    expect(rel(cand({ title: "ChatGPT free: docs, email, prompt guide, new pricing limits" }))).toBe(1);
  });
  it("저수준 개발자 글은 0", () => {
    expect(rel(cand({ title: "CUDA kernel tuning for free" }))).toBe(0);
  });
});

describe("scoreCandidate 구성", () => {
  it("반응이 없으면 반응 항목을 분모에서 뺀다(공식 글이 중립 0.5를 받지 않는다)", () => {
    const official = score(cand({ title: "Introducing Foo 2", summaryRaw: "see the API docs" }));
    expect(official.engagement).toBeNull();
    const w = 25 * official.novelty + 15 * official.innovation + 20 * official.relevance + 15 * official.crossMentions + 10 * official.sourceTrust + 5 * official.recency;
    expect(official.baseTotal).toBeCloseTo((100 * w) / 90, 0);
  });
  it("반응이 있으면 분모 100", () => {
    const s = score(cand({ kind: "community", tier: 3, title: "plain", metrics: { points: 1000 } }));
    expect(s.engagement).toBe(1);
    const w = 20 * s.relevance + 10 + 3 + 5 * s.recency;
    expect(s.baseTotal).toBeCloseTo(w, 0);
  });
  it("혁신성은 신기술성 0.4 미만이면 절반만 인정", () => {
    const c = cand({ title: "Foo is 3x faster", summaryRaw: "" });
    const i = input(c);
    expect(i.signals.novelty).toBeLessThan(0.4);
    expect(i.signals.innovation).toBeGreaterThan(0);
    expect(scoreCandidate(i, PERIOD).innovation).toBeCloseTo(i.signals.innovation / 2, 2);
  });
  it("시너지 가점 +5: 신기술성·혁신성 둘 다 0.6 이상", () => {
    const hot = cand({ title: "Introducing Foo 2: cutting-edge agents, 2x faster", summaryRaw: "open-weights model card huggingface.co/a/b" });
    const s = score(hot);
    expect(s.synergyBonus).toBe(5);
    expect(s.total).toBe(Math.min(100, Math.round(s.baseTotal + 5)));
    expect(score(cand({ title: "plain" })).synergyBonus).toBe(0);
  });
  it("점수는 0~100 정수, 구성 요소와 한 줄 rationale을 남긴다", () => {
    const s = score(cand({ title: "Sierra completes work with Codex", url: "https://openai.com/customer-stories/x" }));
    expect(Number.isInteger(s.total)).toBe(true);
    expect(s.total).toBeGreaterThanOrEqual(0);
    expect(s.total).toBeLessThanOrEqual(100);
    expect(s.rationale).not.toContain("\n");
    expect(s.rationale).toMatch(/신기술.*혁신.*관련.*교차/);
    expect(s.penalties.map((p) => p.type)).toEqual(["customer-story"]);
  });
  it("recency: 기간 끝에 가까울수록 높다, now가 있으면 미래를 now로 제한", () => {
    const early = score(cand({ publishedAt: PERIOD.start.toISOString() }));
    const late = score(cand({ publishedAt: PERIOD.end.toISOString() }));
    expect(early.recency).toBe(0);
    expect(late.recency).toBe(1);
    const capped = scoreCandidate(input(cand({ publishedAt: PERIOD.end.toISOString() })), PERIOD, new Date("2026-12-01T00:00:00Z"));
    expect(capped.recency).toBeLessThan(1);
  });
  it("출처 신뢰: 1등급 1.0 > 2등급 0.6 > 3등급 0.3", () => {
    expect([1, 2, 3].map((tier) => score(cand({ tier })).sourceTrust)).toEqual([1, 0.6, 0.3]);
  });
  it("입력을 바꾸지 않는다", () => {
    const c = Object.freeze(cand({ metrics: Object.freeze({ points: 5 }) }));
    expect(() => score(c)).not.toThrow();
  });
});

describe("감점(5.5)", () => {
  const types = (c: Candidate, over: Partial<ScoreInput> = {}) => score(c, over).penalties.map((p) => [p.type, p.points]);
  it("고객 사례 -25, 요약 -10, 행사 -30, 제휴 -30, 저수준 -15, 의견글 -10", () => {
    expect(types(cand({ title: "x", url: "https://o.com/customer-stories/a" }))).toEqual([["customer-story", 25]]);
    expect(types(cand({ title: "Monthly AI roundup" }))).toEqual([["recap", 10]]);
    expect(types(cand({ title: "Join us at the summit" }))).toEqual([["event", 30]]);
    expect(types(cand({ title: "Acme partnership with Beta" }))).toEqual([["partnership", 30]]);
    expect(types(cand({ title: "Writing a CUDA kernel" }))).toEqual([["developer-low-level", 15]]);
    expect(types(cand({ kind: "community", tier: 3, title: "My thoughts", metrics: { points: 5 } }))).toEqual([["opinion", 10]]);
  });
  it("지난주 중복 -20은 previousDuplicate일 때만", () => {
    expect(types(cand({ title: "plain" }))).toEqual([]);
    expect(types(cand({ title: "plain" }), { previousDuplicate: true })).toEqual([["prev-week", 20]]);
  });
  it("감점 합계가 커도 0 아래로 내려가지 않는다", () => {
    expect(score(cand({ title: "Join us", url: "https://o.com/customer-stories/a" })).total).toBeGreaterThanOrEqual(0);
  });
  it("같은 회사 편중: 점수순 3번째부터 순위당 -5(3번째 -5, 4번째 -10)", () => {
    const mk = (i: number, title: string): Candidate =>
      cand({ url: `https://g.test/${i}`, company: "Acme", title, publishedAt: PERIOD.end.toISOString() });
    const { entries } = analyzeCandidates(
      [mk(1, "Introducing A 2: new on-device agents 2x faster, open-weights model card huggingface.co/a/b"), mk(2, "Introducing B 3"), mk(3, "Foo update"), mk(4, "Bar notes")],
      PERIOD,
    );
    const pen = entries.map((e) => e.score.penalties.find((p) => p.type === "company-concentration")?.points ?? 0);
    expect(pen.slice(0, 2)).toEqual([0, 0]);
    expect(pen[2]).toBe(PENALTY_POINTS["company-concentration"]);
    expect(pen[3]).toBe(PENALTY_POINTS["company-concentration"] * 2);
  });
  it("회사가 없으면 편중 감점이 없고, applyCompanyConcentration은 입력을 바꾸지 않는다", () => {
    const base = score(cand({ title: "x" }));
    const rows = Object.freeze([1, 2, 3, 4].map((i) => Object.freeze({ company: null, score: base, candidate: cand({ url: `https://n.test/${i}` }) })));
    const out = applyCompanyConcentration(rows);
    expect(out.every((r) => r.score === base)).toBe(true);
  });
  it("--prev: 직전 발행 URL과 같으면 -20", () => {
    const c = cand({ url: "https://p.test/a?utm_source=x", title: "plain" });
    const without = analyzeCandidates([c], PERIOD).entries[0]!;
    const withPrev = analyzeCandidates([c], PERIOD, { previousUrls: ["https://p.test/a"] }).entries[0]!;
    expect(without.score.penalties).toEqual([]);
    expect(withPrev.score.penalties.map((p) => p.type)).toEqual(["prev-week"]);
    expect(withPrev.score.total).toBe(Math.max(0, without.score.total - 20));
  });
});
