// @vitest-environment node
import { describe, expect, it } from "vitest";
import { classify } from "../../../scripts/news-pipeline/classify";
import { W49_CANDIDATES } from "../../../scripts/news-pipeline/fixtures/w49-candidates";
import { computeSignals, type SignalContext } from "../../../scripts/news-pipeline/signals";
import type { Candidate } from "../../../scripts/news-pipeline/types";
import { cand, PERIOD } from "./helpers";

const ALONE: SignalContext = { independentSources: 1, hnMaxPoints: 0 };
const sig = (c: Candidate, ctx: SignalContext = ALONE) => computeSignals(c, classify(c), ctx, PERIOD);

describe("신기술성 N1~N5", () => {
  it("Qwen 4: 출시 동사+버전명+최초성(cutting-edge)+실물 = 0.9", () => {
    const s = sig(W49_CANDIDATES.qwen);
    expect(s.noveltyHits).toEqual(["N1", "N2", "N3", "N4"]);
    expect(s.novelty).toBeCloseTo(0.9, 2);
    expect(s.isNewTech).toBe(true);
  });
  it("가점 합은 1.0을 넘지 않는다", () => {
    const s = sig(cand({ title: "Introducing Foo 3: first novel state-of-the-art", summaryRaw: "github.com/a/b demo" }));
    expect(s.novelty).toBeLessThanOrEqual(1);
  });
  it("N5: 기간 내 생성 저장소는 0.30", () => {
    const s = sig(cand({ kind: "code", tier: 3, title: "owner/repo", url: "https://example.com/r", publishedAt: PERIOD.start.toISOString() }));
    expect(s.noveltyHits).toContain("N5");
    expect(s.novelty).toBeCloseTo(0.3, 2);
  });
  it("감쇠: 요약·고객 사례·의견글·회고형 제목은 x0.3", () => {
    const recap = sig(W49_CANDIDATES.googleRecap);
    expect(recap.decayed).toBe(true);
    expect(recap.novelty).toBeCloseTo(0.1, 1);
    expect(sig(W49_CANDIDATES.sierra).novelty).toBe(0);
    const tips = sig(cand({ title: "Introducing 5 tips for Claude 4" }));
    expect(tips.decayed).toBe(true);
    expect(tips.novelty).toBeLessThan(0.5);
  });
  it("신기술 표지 임계는 0.5", () => {
    expect(sig(cand({ title: "Introducing a feature", summaryRaw: "see the API docs" })).isNewTech).toBe(true);
    expect(sig(cand({ title: "Introducing a feature" })).isNewTech).toBe(false);
  });
});

describe("혁신성 I1~I4", () => {
  it("I1 수치, I2 공개 범위, I3은 N3와 함께일 때만", () => {
    const withN3 = sig(W49_CANDIDATES.qwen);
    expect(withN3.innovationHits).toEqual(["I1", "I2", "I3"]);
    expect(withN3.innovation).toBeCloseTo(0.7, 2);
    const noN3 = sig(cand({ title: "Foo runs on-device", summaryRaw: "free" }));
    expect(noN3.innovationHits).not.toContain("I3");
  });
  it("I4 독립 확인: 2곳 이상 또는 HN 300점 이상", () => {
    const c = cand({ title: "plain" });
    expect(sig(c).innovationHits).toEqual([]);
    expect(sig(c, { independentSources: 2, hnMaxPoints: 0 }).innovationHits).toEqual(["I4"]);
    expect(sig(c, { independentSources: 1, hnMaxPoints: 300 }).innovationHits).toEqual(["I4"]);
    expect(sig(c, { independentSources: 1, hnMaxPoints: 299 }).innovationHits).toEqual([]);
  });
  it("혁신성도 1.0을 넘지 않는다", () => {
    const s = sig(cand({ title: "Introducing new Foo 2 agents 3x faster", summaryRaw: "free open-weights" }), { independentSources: 3, hnMaxPoints: 500 });
    expect(s.innovation).toBeLessThanOrEqual(1);
  });
});
