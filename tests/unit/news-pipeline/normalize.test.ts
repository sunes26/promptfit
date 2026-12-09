// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dedupeExact, ruleFilter } from "../../../scripts/news-pipeline/normalize";
import { cand, MID, PERIOD } from "./helpers";

describe("dedupeExact", () => {
  it("추적 파라미터만 다른 URL 을 하나로 합치고 첫 등장 순서를 유지한다", () => {
    const a = cand({ url: "https://example.com/x?utm_source=a", title: "A" });
    const other = cand({ url: "https://example.com/other", title: "O" });
    const b = cand({ url: "https://www.example.com/x/", title: "B" });
    const out = dedupeExact([a, other, b]);
    expect(out.map((c) => c.title)).toEqual(["A", "O"]);
  });
  it("metrics 가 큰 쪽을 남긴다", () => {
    const small = cand({ kind: "community", tier: 2, metrics: { points: 5 }, title: "small" });
    const big = cand({ kind: "community", tier: 3, metrics: { points: 500 }, title: "big" });
    expect(dedupeExact([small, big])[0]?.title).toBe("big");
  });
  it("metrics 가 같으면 tier 가 낮은 쪽, 그래도 같으면 먼저 온 쪽", () => {
    const t3 = cand({ tier: 3, title: "t3" });
    const t1 = cand({ tier: 1, title: "t1" });
    expect(dedupeExact([t3, t1])[0]?.title).toBe("t1");
    const x = cand({ title: "x" });
    const y = cand({ title: "y" });
    expect(dedupeExact([x, y])[0]?.title).toBe("x");
  });
  it("커뮤니티 글은 같은 URL의 공식 글과 합치지 않는다(묶기 단계에서 합산)", () => {
    const official = cand({ url: "https://e.com/p", title: "official" });
    const post = cand({ url: "https://e.com/p", kind: "community", tier: 3, metrics: { points: 100 }, title: "hn" });
    expect(dedupeExact([official, post]).map((c) => c.title)).toEqual(["official", "hn"]);
  });
  it("입력 배열과 후보를 바꾸지 않는다", () => {
    const input = Object.freeze([cand({ title: "a" }), cand({ title: "b" })]);
    const copy = JSON.stringify(input);
    dedupeExact(input);
    expect(JSON.stringify(input)).toBe(copy);
  });
});

describe("ruleFilter", () => {
  it("사유별 카운트를 센다", () => {
    const cands = [
      cand({ url: "https://e.com/1" }), // 통과(공식 tier1, 임계 면제)
      cand({ url: "https://e.com/2", publishedAt: "2026-11-01T00:00:00Z" }), // 기간 밖
      cand({ url: "https://e.com/3", kind: "community", tier: 2, metrics: { points: 3 } }), // 임계 미만
      cand({ url: "https://e.com/4", language: "ja" }), // 언어
      cand({ url: "https://e.com/5", publishedAt: "garbage" }), // 날짜
      cand({ url: "https://e.com/6", kind: "community", tier: 2, metrics: { points: 20, comments: 10 } }), // 통과
    ];
    const { kept, dropped } = ruleFilter(cands, PERIOD);
    expect(kept.map((c) => c.url)).toEqual(["https://e.com/1", "https://e.com/6"]);
    expect(dropped).toMatchObject({
      out_of_period: 1,
      below_threshold: 1,
      unsupported_language: 1,
      invalid_date: 1,
    });
  });
  it("공식 tier1 과 manual 은 임계 면제, 공식 tier2 는 대상 아님(임계 없음)", () => {
    const opts = { minReaction: { official: 100, manual: 100, code: 100 }, languages: ["en"] };
    const { kept } = ruleFilter(
      [
        cand({ url: "https://e.com/a", kind: "official", tier: 1 }),
        cand({ url: "https://e.com/b", kind: "manual", tier: 3 }),
        cand({ url: "https://e.com/c", kind: "official", tier: 2 }),
        cand({ url: "https://e.com/d", kind: "code", tier: 2, metrics: { stars: 10 } }),
      ],
      PERIOD,
      opts,
    );
    expect(kept.map((c) => c.url)).toEqual(["https://e.com/a", "https://e.com/b"]);
  });
  it("기간 경계는 포함이다", () => {
    const { kept } = ruleFilter(
      [
        cand({ url: "https://e.com/s", publishedAt: PERIOD.start.toISOString() }),
        cand({ url: "https://e.com/e", publishedAt: PERIOD.end.toISOString() }),
        cand({ url: "https://e.com/x", publishedAt: new Date(PERIOD.end.getTime() + 1).toISOString() }),
      ],
      PERIOD,
    );
    expect(kept).toHaveLength(2);
  });
  it("입력을 바꾸지 않는다", () => {
    const input = Object.freeze([cand({ publishedAt: MID })]);
    expect(() => ruleFilter(input, PERIOD)).not.toThrow();
  });
});
