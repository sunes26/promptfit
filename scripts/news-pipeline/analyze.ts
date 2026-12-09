// 필터를 통과한 후보 -> 묶기 -> 분류 -> 신호 -> 점수 -> 같은 회사 편중 감점 -> 순위. 입력을 바꾸지 않는다.
import { z } from "zod";
import { classify, type Classification } from "./classify";
import { clusterCandidates, hnMaxPoints, independentSourceCount, mergeMetrics } from "./cluster";
import { defaultRules, type Rules } from "./rules";
import { PENALTY_POINTS, scoreCandidate, scoreSchema, withPenalty, type Score } from "./score";
import { withEditorFields } from "./editor-fields";
import { computeSignals, type Signals } from "./signals";
import { candidateSchema, type Candidate, type CandidateMetrics, type Period } from "./types";
import { normalizeUrl } from "./url";

export const COMPANY_FREE_RANKS = 2;

export const reportEntrySchema = z.object({
  rank: z.number().int().positive(),
  candidate: candidateSchema,
  category: z.string(),
  promoType: z.string(),
  depth: z.string(),
  company: z.string().nullable(),
  koreaRelated: z.boolean(),
  isNewTech: z.boolean(),
  manual: z.boolean(),
  signals: z.object({
    novelty: z.number(),
    innovation: z.number(),
    noveltyHits: z.array(z.string()),
    innovationHits: z.array(z.string()),
    decayed: z.boolean(),
  }),
  clusterId: z.string(),
  clusterSize: z.number().int().positive(),
  clusterUrls: z.array(z.string()),
  independentSources: z.number().int().positive(),
  metrics: z.object({
    stars: z.number().optional(),
    points: z.number().optional(),
    comments: z.number().optional(),
    views: z.number().optional(),
    likes: z.number().optional(),
  }),
  score: scoreSchema,
});
export type ReportEntry = z.infer<typeof reportEntrySchema>;

export interface AnalyzeOptions {
  readonly rules?: Rules;
  readonly now?: Date;
  /** 직전 발행본 URL 목록(--prev). 있을 때만 지난주 중복 감점을 적용한다. */
  readonly previousUrls?: readonly string[];
}

interface Rankable {
  readonly score: Score;
  readonly candidate: Candidate;
}

function compareEntries(a: Rankable, b: Rankable): number {
  if (b.score.total !== a.score.total) return b.score.total - a.score.total;
  const ta = Date.parse(a.candidate.publishedAt);
  const tb = Date.parse(b.candidate.publishedAt);
  if (tb !== ta && !Number.isNaN(ta) && !Number.isNaN(tb)) return tb - ta;
  return a.candidate.url < b.candidate.url ? -1 : a.candidate.url > b.candidate.url ? 1 : 0;
}

/**
 * 같은 회사 편중(5.5): 점수순으로 그 회사의 3번째 후보부터 순위당 -5점(3번째 -5, 4번째 -10 ...).
 * 감점 전 점수로 회사 안 순서를 정하고 한 번만 적용한다.
 */
export function applyCompanyConcentration<T extends { company: string | null; score: Score; candidate: Candidate }>(
  entries: readonly T[],
): T[] {
  const ordered = [...entries].sort((a, b) => compareEntries(a, b));
  const seen = new Map<string, number>();
  const penalized = new Map<T, T>();
  for (const e of ordered) {
    if (!e.company) continue;
    const key = e.company.toLowerCase();
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    if (n > COMPANY_FREE_RANKS) {
      const points = PENALTY_POINTS["company-concentration"] * (n - COMPANY_FREE_RANKS);
      const penalty = { type: "company-concentration", points, reason: `같은 회사(${e.company}) ${n}번째 후보` };
      penalized.set(e, { ...e, score: withPenalty(e.score, penalty) });
    }
  }
  return entries.map((e) => penalized.get(e) ?? e);
}

export interface AnalyzeResult {
  readonly entries: readonly ReportEntry[];
  /** 묶음에 접힌(대표가 아닌) 후보 수 */
  readonly folded: number;
}

export function analyzeCandidates(
  kept: readonly Candidate[],
  period: Period,
  opts: AnalyzeOptions = {},
): AnalyzeResult {
  const rules = opts.rules ?? defaultRules();
  const prev = new Set((opts.previousUrls ?? []).map((u) => normalizeUrl(u) ?? u));
  const clusters = clusterCandidates(kept, rules);

  const draft = clusters.map((cl) => {
    const rep = cl.representative;
    const classification: Classification = classify(rep, rules);
    const metrics: CandidateMetrics = mergeMetrics(cl.members);
    const independentSources = independentSourceCount(cl.members);
    const hn = hnMaxPoints(cl.members);
    const signals: Signals = computeSignals(rep, classification, { independentSources, hnMaxPoints: hn }, period, rules);
    const previousDuplicate = cl.members.some((m) => prev.has(normalizeUrl(m.url) ?? m.url));
    const score = scoreCandidate(
      { candidate: rep, classification, signals, metrics, independentSources, hnMaxPoints: hn, previousDuplicate },
      period,
      opts.now,
      rules,
    );
    return {
      candidate: withEditorFields(rep, cl.members),
      category: classification.category,
      promoType: classification.promoType,
      depth: classification.depth,
      company: classification.company,
      koreaRelated: classification.koreaRelated,
      isNewTech: signals.isNewTech,
      manual: cl.members.some((m) => m.kind === "manual"),
      signals: {
        novelty: signals.novelty,
        innovation: signals.innovation,
        noveltyHits: [...signals.noveltyHits],
        innovationHits: [...signals.innovationHits],
        decayed: signals.decayed,
      },
      clusterId: cl.id,
      clusterSize: cl.members.length,
      clusterUrls: cl.members.filter((m) => m !== rep).map((m) => m.url),
      independentSources,
      metrics,
      score,
    };
  });

  const adjusted = applyCompanyConcentration(draft);
  const entries = [...adjusted]
    .sort((a, b) => compareEntries(a, b))
    .map((e, i) => ({ ...e, rank: i + 1 }));
  return { entries, folded: kept.length - clusters.length };
}
