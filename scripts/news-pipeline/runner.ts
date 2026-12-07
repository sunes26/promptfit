// 수집기 격리 실행과 보고서 생성(중복 제거 -> 필터 -> 순위).
import { z } from "zod";
import { candidateSchema } from "./types";
import { dedupeExact, DEFAULT_FILTER_OPTIONS, ruleFilter, type FilterOptions } from "./normalize";
import { rankCandidates } from "./score";
import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "./types";

const DEFAULT_TIMEOUT_MS = 60_000;

export interface RunOptions {
  readonly timeoutMs?: number;
}

export interface RunOutput {
  readonly results: readonly CollectorResult[];
  readonly all: readonly Candidate[];
}

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`시간 초과(${ms}ms)`)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

function failed(name: string, reason: string): CollectorResult {
  return { collector: name, candidates: [], skipped: `오류: ${reason}`, warnings: [] };
}

/** 외부 입력이므로 후보를 스키마로 검증하고, 틀린 항목은 버리고 경고로 남긴다. */
function sanitize(result: CollectorResult): CollectorResult {
  const valid: Candidate[] = [];
  let invalid = 0;
  for (const c of result.candidates) {
    const parsed = candidateSchema.safeParse(c);
    if (parsed.success) valid.push(parsed.data);
    else invalid += 1;
  }
  const warnings =
    invalid > 0 ? [...result.warnings, `형식이 틀린 후보 ${invalid}건 제외`] : [...result.warnings];
  return { ...result, candidates: valid, warnings };
}

async function runOne(
  collector: Collector,
  period: Period,
  deps: CollectorDeps,
  timeoutMs: number,
): Promise<CollectorResult> {
  try {
    const res = await withTimeout(Promise.resolve().then(() => collector.collect(period, deps)), timeoutMs);
    return sanitize({ ...res, collector: collector.name });
  } catch (err) {
    const reason = messageOf(err);
    deps.log.warn(`${collector.name}: ${reason}`);
    return failed(collector.name, reason);
  }
}

export async function runCollectors(
  collectors: readonly Collector[],
  period: Period,
  deps: CollectorDeps,
  opts: RunOptions = {},
): Promise<RunOutput> {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const results = await Promise.all(collectors.map((c) => runOne(c, period, deps, timeoutMs)));
  return { results, all: results.flatMap((r) => r.candidates) };
}

const scoreSchema = z.object({
  engagement: z.number(),
  recency: z.number(),
  sourceTier: z.number(),
  total: z.number(),
  rationale: z.string(),
});

export const weeklyReportSchema = z.object({
  weekKey: z.string().regex(/^\d{4}-W\d{2}$/),
  period: z.object({ start: z.string(), end: z.string() }),
  generatedAt: z.string(),
  perSource: z.array(
    z.object({
      collector: z.string(),
      count: z.number().int().nonnegative(),
      skipped: z.string().optional(),
      warnings: z.array(z.string()),
    }),
  ),
  dropped: z.record(z.string(), z.number().int().nonnegative()),
  totals: z.object({
    collected: z.number().int(),
    afterDedupe: z.number().int(),
    kept: z.number().int(),
    top: z.number().int(),
  }),
  top: z.array(z.object({ rank: z.number().int().positive(), candidate: candidateSchema, score: scoreSchema })),
});
export type WeeklyReport = z.infer<typeof weeklyReportSchema>;

export interface BuildReportInput {
  readonly period: Period;
  readonly output: RunOutput;
  readonly now: Date;
  readonly topN: number;
  readonly filter?: FilterOptions;
}

export function buildReport(input: BuildReportInput): WeeklyReport {
  const { period, output, now, topN } = input;
  const deduped = dedupeExact(output.all);
  const { kept, dropped } = ruleFilter(deduped, period, input.filter ?? DEFAULT_FILTER_OPTIONS);
  const ranked = rankCandidates(kept, period, topN, now);
  return weeklyReportSchema.parse({
    weekKey: period.weekKey,
    period: { start: period.start.toISOString(), end: period.end.toISOString() },
    generatedAt: now.toISOString(),
    perSource: output.results.map((r) => ({
      collector: r.collector,
      count: r.candidates.length,
      ...(r.skipped ? { skipped: r.skipped } : {}),
      warnings: [...r.warnings],
    })),
    dropped: { ...dropped, duplicate: output.all.length - deduped.length },
    totals: {
      collected: output.all.length,
      afterDedupe: deduped.length,
      kept: kept.length,
      top: ranked.length,
    },
    top: ranked.map((r, i) => ({ rank: i + 1, candidate: r.candidate, score: r.score })),
  });
}
