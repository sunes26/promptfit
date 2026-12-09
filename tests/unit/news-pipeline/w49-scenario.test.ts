// @vitest-environment node
import { describe, expect, it } from "vitest";
import { analyzeCandidates, type ReportEntry } from "../../../scripts/news-pipeline/analyze";
import { W49_CANDIDATES, W49_ESTIMATES, W49_ESTIMATE_TOLERANCE } from "../../../scripts/news-pipeline/fixtures/w49-candidates";
import { PERIOD } from "./helpers";

const NOW = new Date("2026-12-04T12:00:00+09:00");
const { entries } = analyzeCandidates(Object.values(W49_CANDIDATES), PERIOD, { now: NOW });
const byKey = (key: keyof typeof W49_CANDIDATES): ReportEntry => {
  const e = entries.find((x) => x.candidate.url === W49_CANDIDATES[key].url);
  if (!e) throw new Error(`entry 없음: ${key}`);
  return e;
};
const total = (key: keyof typeof W49_CANDIDATES): number => byKey(key).score.total;

describe("W49 시나리오(설계안 8·11장)", () => {
  it("실제 점수 표(출력용)", () => {
    const rows = (Object.keys(W49_CANDIDATES) as (keyof typeof W49_CANDIDATES)[]).map((k) => `${k}: ${total(k)} (추정 ${W49_ESTIMATES[k]}) ${byKey(k).score.rationale}`);
    expect(rows.length).toBe(7);
    if (process.env.W49_PRINT) process.stdout.write(`${rows.join("\n")}\n`);
  });

  it("① Qwen 4 > MedGemma 2 > Gemini API 기능 > Google 월간 요약 > 의견글·고객 사례·NVIDIA 저수준 글", () => {
    expect(total("qwen")).toBeGreaterThan(total("medgemma"));
    expect(total("medgemma")).toBeGreaterThan(total("geminiApi"));
    expect(total("geminiApi")).toBeGreaterThan(total("googleRecap"));
    for (const low of ["hnOpinion", "sierra", "nvidiaKernel"] as const) {
      expect(total("googleRecap")).toBeGreaterThan(total(low));
    }
  });

  it("② 공식 글끼리 점수 차이가 10점 이상 벌어진다", () => {
    const official = entries.filter((e) => e.candidate.kind === "official").map((e) => e.score.total);
    expect(Math.max(...official) - Math.min(...official)).toBeGreaterThanOrEqual(10);
    expect(total("qwen") - total("geminiApi")).toBeGreaterThanOrEqual(10);
  });

  it("③ HN 의견글이 1위가 아니다(반응 1698이어도 의견글 감점·신기술성 0)", () => {
    expect(byKey("hnOpinion").rank).toBeGreaterThan(1);
    expect(byKey("hnOpinion").promoType).toBe("opinion");
    expect(entries[0]?.candidate.url).toBe(W49_CANDIDATES.qwen.url);
  });

  it("④ 고객 사례가 신모델 공개보다 낮다", () => {
    expect(byKey("sierra").promoType).toBe("customer-story");
    expect(total("sierra")).toBeLessThan(total("qwen"));
    expect(total("sierra")).toBeLessThan(total("medgemma"));
  });

  it(`점수가 설계안 11장 수기 추정과 ±${W49_ESTIMATE_TOLERANCE} 이내다(값 고정 아님)`, () => {
    for (const key of Object.keys(W49_CANDIDATES) as (keyof typeof W49_CANDIDATES)[]) {
      expect(Math.abs(total(key) - W49_ESTIMATES[key]), key).toBeLessThanOrEqual(W49_ESTIMATE_TOLERANCE);
    }
  });

  it("신기술 표지(신기술성 0.5 이상): Qwen·MedGemma·Gemini API 기능만. 요약·사례·의견글·저수준 글은 아님", () => {
    const flagged = entries.filter((e) => e.isNewTech).map((e) => e.candidate.url).sort();
    expect(flagged).toEqual([W49_CANDIDATES.qwen.url, W49_CANDIDATES.medgemma.url, W49_CANDIDATES.geminiApi.url].sort());
    expect(byKey("qwen").score.engagement).toBeNull();
    expect(byKey("hnOpinion").score.engagement).toBe(1);
  });

  it("Google 3건 중 점수 3번째 후보에 같은 회사 편중 감점 -5", () => {
    const g = entries.filter((e) => e.company === "Google");
    expect(g).toHaveLength(3);
    const third = g[2];
    expect(third?.score.penalties.map((p) => p.type)).toContain("company-concentration");
    expect(g[0]?.score.penalties.map((p) => p.type)).not.toContain("company-concentration");
  });
});
