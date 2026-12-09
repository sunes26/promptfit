// 신기술성·혁신성 룰 신호(5.4 (1)). 제목·요약·URL만 본다. 순수 함수.
import { textOf, type Classification } from "./classify";
import { defaultRules, matchesAny, modelKeyOf, type Rules, type SignalRule } from "./rules";
import type { Candidate, Period } from "./types";

/** 묶음에서 계산한 교차 확인 정보. 혁신성 I4에 쓴다. */
export interface SignalContext {
  readonly independentSources: number;
  readonly hnMaxPoints: number;
  /** 저장소 별 주간 증가(미구현 수집기라 보통 undefined) */
  readonly starsDelta?: number;
}

export interface Signals {
  /** 0~1. 감쇠 적용 후 */
  readonly novelty: number;
  /** 0~1 (신기술성 0.4 미만 절반 처리는 점수 단계에서) */
  readonly innovation: number;
  readonly noveltyHits: readonly string[];
  readonly innovationHits: readonly string[];
  /** 감쇠 계수가 적용됐는지 */
  readonly decayed: boolean;
  readonly isNewTech: boolean;
}

export const NEW_TECH_THRESHOLD = 0.5;
const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;

function ruleHit(rule: SignalRule, c: Candidate, rules: Rules): boolean {
  if (rule.modelKey && modelKeyOf(c.title, rules) !== null) return true;
  return matchesAny(rule.patterns, textOf(c, rule.fields));
}

function isDecayed(c: Candidate, cls: Classification, rules: Rules): boolean {
  const d = rules.novelty.decay;
  return d.promoTypes.includes(cls.promoType) || matchesAny(d.titlePatterns, c.title);
}

function noveltyOf(c: Candidate, cls: Classification, rules: Rules, period: Period) {
  const n = rules.novelty;
  const hits: string[] = [];
  let sum = 0;
  for (const id of ["N1", "N2", "N3", "N4"] as const) {
    if (ruleHit(n[id], c, rules)) {
      hits.push(id);
      sum += n[id].weight;
    }
  }
  const created = Date.parse(c.publishedAt);
  if (c.kind === "code" && created >= period.start.getTime() && created <= period.end.getTime()) {
    hits.push("N5");
    sum += n.N5.weight;
  }
  const decayed = isDecayed(c, cls, rules);
  const value = clamp01(sum) * (decayed ? n.decay.factor : 1);
  return { value: round2(value), hits, decayed };
}

function innovationOf(c: Candidate, ctx: SignalContext, noveltyHits: readonly string[], rules: Rules) {
  const i = rules.innovation;
  const hits: string[] = [];
  let sum = 0;
  for (const id of ["I1", "I2", "I3"] as const) {
    const rule = i[id];
    if (rule.requires && !noveltyHits.includes(rule.requires)) continue;
    if (ruleHit(rule, c, rules)) {
      hits.push(id);
      sum += rule.weight;
    }
  }
  const i4 = i.I4;
  const independent =
    ctx.independentSources >= i4.minIndependentSources ||
    ctx.hnMaxPoints >= i4.minHnPoints ||
    (ctx.starsDelta ?? 0) >= i4.minStarsDelta;
  if (independent) {
    hits.push("I4");
    sum += i4.weight;
  }
  return { value: round2(clamp01(sum)), hits };
}

export function computeSignals(
  c: Candidate,
  cls: Classification,
  ctx: SignalContext,
  period: Period,
  rules: Rules = defaultRules(),
): Signals {
  const nov = noveltyOf(c, cls, rules, period);
  const inn = innovationOf(c, ctx, nov.hits, rules);
  return {
    novelty: nov.value,
    innovation: inn.value,
    noveltyHits: nov.hits,
    innovationHits: inn.hits,
    decayed: nov.decayed,
    isNewTech: nov.value >= NEW_TECH_THRESHOLD,
  };
}
