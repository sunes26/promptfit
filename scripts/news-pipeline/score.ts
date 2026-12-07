// 규칙 기반 점수(순수 함수). 설계안 5장 가중치 중 engagement 20, recency 10, source_tier 15만 쓴다.
import type { Candidate, Period } from "./types";

export const WEIGHTS = { engagement: 20, recency: 10, sourceTier: 15 } as const;
const WEIGHT_SUM = WEIGHTS.engagement + WEIGHTS.recency + WEIGHTS.sourceTier;
const NEUTRAL_ENGAGEMENT = 0.5;
const TIER_SCORE: Readonly<Record<number, number>> = { 1: 1.0, 2: 0.6, 3: 0.3 };
/** 이 값이면 engagement 1.0 */
const ENGAGEMENT_CAP = { community: 1000, code: 5000, video: 200_000 } as const;

export interface Score {
  readonly engagement: number;
  readonly recency: number;
  readonly sourceTier: number;
  readonly total: number;
  readonly rationale: string;
}

export interface ScoredCandidate {
  readonly candidate: Candidate;
  readonly score: Score;
}

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));
const logScale = (value: number, cap: number): number =>
  clamp01(Math.log10(1 + Math.max(0, value)) / Math.log10(1 + cap));

function engagementOf(c: Candidate): { value: number; label: string } {
  const m = c.metrics;
  switch (c.kind) {
    case "community": {
      const raw = (m.points ?? 0) + (m.comments ?? 0) * 2;
      return { value: logScale(raw, ENGAGEMENT_CAP.community), label: `반응 ${raw}` };
    }
    case "code": {
      const raw = m.stars ?? 0;
      return { value: logScale(raw, ENGAGEMENT_CAP.code), label: `별 ${raw}` };
    }
    case "video": {
      const raw = m.views ?? 0;
      return { value: logScale(raw, ENGAGEMENT_CAP.video), label: `조회 ${raw}` };
    }
    default:
      return { value: NEUTRAL_ENGAGEMENT, label: "반응 중립" };
  }
}

function recencyOf(c: Candidate, period: Period, now?: Date): number {
  const published = Date.parse(c.publishedAt);
  if (Number.isNaN(published)) return 0;
  const cap = now ? Math.min(now.getTime(), period.end.getTime()) : period.end.getTime();
  const span = period.end.getTime() - period.start.getTime();
  if (span <= 0) return 0;
  return clamp01((Math.min(published, cap) - period.start.getTime()) / span);
}

export function scoreCandidate(c: Candidate, period: Period, now?: Date): Score {
  const eng = engagementOf(c);
  const recency = recencyOf(c, period, now);
  const sourceTier = TIER_SCORE[c.tier] ?? 0;
  const sum =
    eng.value * WEIGHTS.engagement + recency * WEIGHTS.recency + sourceTier * WEIGHTS.sourceTier;
  const total = Math.round((sum / WEIGHT_SUM) * 100);
  const rationale = `${eng.label}(${Math.round(eng.value * 100)}%), 최신성 ${Math.round(recency * 100)}%, 출처 ${c.tier}등급`;
  return { engagement: eng.value, recency, sourceTier, total, rationale };
}

function compare(a: ScoredCandidate, b: ScoredCandidate): number {
  if (b.score.total !== a.score.total) return b.score.total - a.score.total;
  const ta = Date.parse(a.candidate.publishedAt);
  const tb = Date.parse(b.candidate.publishedAt);
  if (tb !== ta && !Number.isNaN(ta) && !Number.isNaN(tb)) return tb - ta;
  return a.candidate.url < b.candidate.url ? -1 : a.candidate.url > b.candidate.url ? 1 : 0;
}

export function rankCandidates(
  cands: readonly Candidate[],
  period: Period,
  topN: number,
  now?: Date,
): ScoredCandidate[] {
  return cands
    .map((candidate) => ({ candidate, score: scoreCandidate(candidate, period, now) }))
    .sort(compare)
    .slice(0, Math.max(0, topN));
}
