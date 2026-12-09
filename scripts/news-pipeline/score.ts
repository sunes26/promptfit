// 규칙 기반 점수(5.3~5.6, 순수 함수). 7항목 가중합 + 시너지 가점 - 감점. 반응 지표가 없으면 그 항목은 분모에서 뺀다.
import { z } from "zod";
import { textOf, type Classification } from "./classify";
import { defaultRules, matchedPatterns, type Rules } from "./rules";
import type { Signals } from "./signals";
import type { Candidate, CandidateMetrics, Period } from "./types";

export const WEIGHTS = {
  novelty: 25,
  innovation: 15,
  relevance: 20,
  crossMentions: 15,
  engagement: 10,
  sourceTrust: 10,
  recency: 5,
} as const;

export const PENALTY_POINTS = {
  "customer-story": 25,
  recap: 10,
  event: 30,
  partnership: 30,
  "developer-low-level": 15,
  opinion: 10,
  "prev-week": 20,
  "company-concentration": 5,
} as const;
export type PenaltyType = keyof typeof PENALTY_POINTS;

export const SYNERGY_BONUS = 5;
export const SYNERGY_MIN = 0.6;
export const INNOVATION_NOVELTY_FLOOR = 0.4;
const TIER_TRUST: Readonly<Record<number, number>> = { 1: 1.0, 2: 0.6, 3: 0.3 };
const CROSS_STEPS = [0, 0.5, 0.8, 1.0] as const;
const HN_BUMP_POINTS = 200;
/** 이 값이면 engagement 1.0 */
const ENGAGEMENT_CAP = { community: 1000, code: 5000, video: 200_000 } as const;

export const penaltySchema = z.object({
  type: z.string(),
  points: z.number(),
  reason: z.string(),
});
export type Penalty = z.infer<typeof penaltySchema>;

export const scoreSchema = z.object({
  novelty: z.number(),
  innovation: z.number(), // 신기술성 0.4 미만이면 절반으로 줄인 값
  relevance: z.number(),
  crossMentions: z.number(),
  engagement: z.number().nullable(),
  sourceTrust: z.number(),
  recency: z.number(),
  baseTotal: z.number(),
  penalties: z.array(penaltySchema),
  synergyBonus: z.number(),
  total: z.number(),
  rationale: z.string(),
});
export type Score = z.infer<typeof scoreSchema>;

export interface ScoreInput {
  readonly candidate: Candidate;
  readonly classification: Classification;
  readonly signals: Signals;
  /** 묶음 전체 반응 합산 */
  readonly metrics: CandidateMetrics;
  readonly independentSources: number;
  readonly hnMaxPoints: number;
  /** 직전 발행본과 같은 URL인지(--prev) */
  readonly previousDuplicate: boolean;
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const clamp100 = (n: number): number => Math.min(100, Math.max(0, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;
const logScale = (value: number, cap: number): number =>
  clamp01(Math.log10(1 + Math.max(0, value)) / Math.log10(1 + cap));

/** 반응 지표가 하나도 없으면 null. 여러 종류가 있으면 가장 높은 값. */
export function engagementOf(m: CandidateMetrics): number | null {
  const values: number[] = [];
  if (m.points !== undefined || m.comments !== undefined) {
    values.push(logScale((m.points ?? 0) + (m.comments ?? 0) * 2, ENGAGEMENT_CAP.community));
  }
  if (m.stars !== undefined) values.push(logScale(m.stars, ENGAGEMENT_CAP.code));
  if (m.views !== undefined) values.push(logScale(m.views, ENGAGEMENT_CAP.video));
  return values.length === 0 ? null : Math.max(...values);
}

export function recencyOf(c: Candidate, period: Period, now?: Date): number {
  const published = Date.parse(c.publishedAt);
  if (Number.isNaN(published)) return 0;
  const cap = now ? Math.min(now.getTime(), period.end.getTime()) : period.end.getTime();
  const span = period.end.getTime() - period.start.getTime();
  if (span <= 0) return 0;
  return clamp01((Math.min(published, cap) - period.start.getTime()) / span);
}

/** 교차 언급 값(5.3): 1곳 0, 2곳 0.5, 3곳 0.8, 4곳 이상 1.0. 묶음 안 HN이 200점 이상이면 한 단계 올림. */
export function crossMentionsOf(independentSources: number, hnPoints: number): number {
  const base = Math.min(Math.max(independentSources, 1), 4) - 1;
  const bump = independentSources >= 2 && hnPoints >= HN_BUMP_POINTS ? 1 : 0;
  return CROSS_STEPS[Math.min(base + bump, CROSS_STEPS.length - 1)] as number;
}

/** 독자 관련성(5.6): 기본값 + 키워드 가감. 저수준 개발자 글은 0. */
export function relevanceOf(c: Candidate, cls: Classification, rules: Rules): { value: number; hits: string[] } {
  if (cls.depth === "developer-low-level") return { value: 0, hits: [] };
  const r = rules.relevance;
  const text = textOf(c, r.fields);
  const hits: string[] = [];
  let value = r.base;
  for (const key of ["general", "work", "howto", "policy"] as const) {
    if (matchedPatterns(r[key].patterns, text) > 0) {
      hits.push(key);
      value += r[key].weight;
    }
  }
  return { value: round2(clamp01(value)), hits };
}

function penaltiesOf(input: ScoreInput): Penalty[] {
  const { promoType, depth } = input.classification;
  const out: Penalty[] = [];
  const add = (type: PenaltyType, reason: string) => out.push({ type, points: PENALTY_POINTS[type], reason });
  if (promoType === "customer-story") add("customer-story", "고객 사례");
  else if (promoType === "recap") add("recap", "월간·연간 요약");
  else if (promoType === "event") add("event", "행사·채용 안내");
  else if (promoType === "partnership") add("partnership", "제휴 안내");
  else if (promoType === "opinion") add("opinion", "커뮤니티 의견글");
  if (depth === "developer-low-level") add("developer-low-level", "저수준 개발자 전용");
  if (input.previousDuplicate) add("prev-week", "지난주 발행과 같은 사건");
  return out;
}

const fmt = (n: number): string => String(round2(n));

function rationaleOf(input: ScoreInput, s: Omit<Score, "rationale">, relevanceHits: readonly string[]): string {
  const sg = input.signals;
  const parts = [
    `신기술 ${fmt(s.novelty)}(${sg.noveltyHits.join(",") || "없음"}${sg.decayed ? ", 회고·홍보 감쇠" : ""})`,
    `혁신 ${fmt(s.innovation)}(${sg.innovationHits.join(",") || "없음"})`,
    `관련 ${fmt(s.relevance)}${relevanceHits.length > 0 ? `(${relevanceHits.join(",")})` : ""}`,
    `교차 ${fmt(s.crossMentions)}(${input.independentSources}곳)`,
    s.engagement === null ? "반응 없음(항목 제외)" : `반응 ${fmt(s.engagement)}`,
    `출처 ${input.candidate.tier}등급`,
    `최신성 ${fmt(s.recency)}`,
  ];
  return withPenaltyTail(parts.join(" · "), s.penalties, s.synergyBonus);
}

function withPenaltyTail(core: string, penalties: readonly Penalty[], bonus: number): string {
  const tail: string[] = [];
  if (bonus > 0) tail.push(`가점 +${bonus}`);
  for (const p of penalties) tail.push(`${p.reason} -${p.points}`);
  return tail.length > 0 ? `${core} · ${tail.join(" · ")}` : core;
}

function coreOf(rationale: string, penalties: readonly Penalty[], bonus: number): string {
  const tail = withPenaltyTail("", penalties, bonus);
  return tail ? rationale.slice(0, rationale.length - tail.length) : rationale;
}

export function scoreCandidate(input: ScoreInput, period: Period, now?: Date, rules: Rules = defaultRules()): Score {
  const { signals } = input;
  const rel = relevanceOf(input.candidate, input.classification, rules);
  const innovation = signals.novelty < INNOVATION_NOVELTY_FLOOR ? signals.innovation / 2 : signals.innovation;
  const values = {
    novelty: signals.novelty,
    innovation: round2(innovation),
    relevance: rel.value,
    crossMentions: crossMentionsOf(input.independentSources, input.hnMaxPoints),
    engagement: engagementOf(input.metrics),
    sourceTrust: TIER_TRUST[input.candidate.tier] ?? 0,
    recency: round2(recencyOf(input.candidate, period, now)),
  };
  let sum = 0;
  let weights = 0;
  for (const key of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) {
    const v = values[key];
    if (v === null) continue;
    sum += WEIGHTS[key] * v;
    weights += WEIGHTS[key];
  }
  const baseTotal = Math.round((100 * sum) / weights * 10) / 10;
  const synergyBonus = signals.novelty >= SYNERGY_MIN && signals.innovation >= SYNERGY_MIN ? SYNERGY_BONUS : 0;
  const penalties = penaltiesOf(input);
  const partial = {
    ...values,
    baseTotal,
    penalties,
    synergyBonus,
    total: finalTotal(baseTotal, synergyBonus, penalties),
  };
  return { ...partial, rationale: rationaleOf(input, partial, rel.hits) };
}

function finalTotal(base: number, bonus: number, penalties: readonly Penalty[]): number {
  return Math.round(clamp100(base + bonus - penalties.reduce((a, p) => a + p.points, 0)));
}

/** 감점을 하나 더한 새 Score를 돌려준다(같은 회사 편중처럼 순위가 정해진 뒤 붙는 감점용). */
export function withPenalty(score: Score, penalty: Penalty): Score {
  const penalties = [...score.penalties, penalty];
  const core = coreOf(score.rationale, score.penalties, score.synergyBonus);
  return {
    ...score,
    penalties,
    total: finalTotal(score.baseTotal, score.synergyBonus, penalties),
    rationale: withPenaltyTail(core, penalties, score.synergyBonus),
  };
}
