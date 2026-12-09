// 수집기 격리 실행과 보고서 생성(중복 제거 -> 필터 -> 묶기·분류·점수 -> 후보 목록).
import { z } from "zod";
import { candidateSchema } from "./types";
import { dedupeExact, DEFAULT_FILTER_OPTIONS, ruleFilter, type FilterOptions } from "./normalize";
import { analyzeCandidates, reportEntrySchema } from "./analyze";
import { imageProbeSchema, type ImageProbe, type ProbeFn } from "./media/probe-rules";
import { buildShortlistWithImages, DEFAULT_PER_CATEGORY, eligibleEntries, MIN_SCORE, type ShortlistResult } from "./shortlist";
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

export const NO_MANUAL_WARNING =
  "수동 제출이 0건입니다. 주간 확인 목록(설계안 3.1: Anthropic·Meta AI, 제품 릴리스 노트, 국내 발표 등)을 확인해 manual/에 제출하세요.";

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
  warnings: z.array(z.string()),
  totals: z.object({
    collected: z.number().int(),
    afterDedupe: z.number().int(),
    kept: z.number().int(),
    /** 묶음 대표만 센 후보 수(candidates 길이) */
    candidates: z.number().int(),
    /** 묶음에 접힌 후보 수 */
    folded: z.number().int(),
    shortlist: z.number().int(),
    manual: z.number().int(),
  }),
  minScore: z.number(),
  perCategory: z.number().int().positive(),
  candidates: z.array(reportEntrySchema),
  shortlist: z.array(
    reportEntrySchema.extend({
      group: z.string(),
      imageProbe: imageProbeSchema.optional(),
      needsImageSearch: z.boolean().optional(),
    }),
  ),
  /** 이미지 필터 상태: on(실제 탐지), dry-run(탐지 생략), off(--no-image-filter 또는 옛 보고서) */
  imageFilter: z.enum(["on", "dry-run", "off"]).default("off"),
  /** 원문 이미지가 없어(또는 못 열어) 후보 목록에서 제외한 후보 */
  excludedForImage: z
    .array(
      z.object({
        rank: z.number().int().positive(),
        title: z.string(),
        url: z.string(),
        reason: z.enum(["no-image", "image-probe-error"]),
        detail: z.string().optional(),
      }),
    )
    .default([]),
});
export type WeeklyReport = z.infer<typeof weeklyReportSchema>;

export interface BuildReportInput {
  readonly period: Period;
  readonly output: RunOutput;
  readonly now: Date;
  /** 후보 목록의 카테고리별 상한(기본 8) */
  readonly perCategory?: number;
  readonly filter?: FilterOptions;
  /** 직전 발행본 URL 목록(--prev) */
  readonly previousUrls?: readonly string[];
}

export const IMAGE_SEARCH_HINT =
  "에디터가 chrome-mcp 등으로 원문 관련 이미지를 찾아 manual JSON의 imageUrl(과 imageSource)에 적어야 함";

export interface ImageProbeStage {
  /** live: 실제 탐지, dry-run: 네트워크 없는 결정적 탐지 */
  readonly mode: "live" | "dry-run";
  readonly run: ProbeFn;
}

export interface BuildReportWithImagesInput extends BuildReportInput {
  /** 없으면 이미지 필터를 적용하지 않는다(--no-image-filter) */
  readonly imageProbe?: ImageProbeStage;
}

type Analysis = ReturnType<typeof analyze>;

function analyze(input: BuildReportInput) {
  const { period, output, now } = input;
  const deduped = dedupeExact(output.all);
  const { kept, dropped } = ruleFilter(deduped, period, input.filter ?? DEFAULT_FILTER_OPTIONS);
  const { entries, folded } = analyzeCandidates(kept, period, { now, previousUrls: input.previousUrls });
  return { deduped, kept, dropped, entries, folded };
}

export const VIDEO_ONLY_HINT = "에디터가 영상 한 장면을 캡처해 imageUrl로 쓰거나 다른 이미지를 찾으세요";

function imageWarnings(result: ShortlistResult): string[] {
  const important = result.rows
    .filter((r) => r.needsImageSearch && r.imageProbe?.status !== "video-only")
    .map((r) => `중요 표시 소식에 이미지가 없습니다(#${r.rank} ${r.candidate.title}): ${IMAGE_SEARCH_HINT}`);
  const videoOnly = result.rows.filter((r) => r.imageProbe?.status === "video-only").length;
  return [...important, ...(videoOnly > 0 ? [`영상만 있음 ${videoOnly}건: ${VIDEO_ONLY_HINT}`] : [])];
}

function assemble(
  input: BuildReportInput,
  a: Analysis,
  probes: ReadonlyMap<string, ImageProbe> | undefined,
  mode: "on" | "dry-run" | "off",
): WeeklyReport {
  const { period, output, now } = input;
  const perCategory = input.perCategory ?? DEFAULT_PER_CATEGORY;
  const result = buildShortlistWithImages(a.entries, { perCategory, minScore: MIN_SCORE, probes });
  const manual = output.all.filter((c) => c.kind === "manual").length;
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
    dropped: { ...a.dropped, duplicate: output.all.length - a.deduped.length },
    warnings: [...(manual === 0 ? [NO_MANUAL_WARNING] : []), ...imageWarnings(result)],
    totals: {
      collected: output.all.length,
      afterDedupe: a.deduped.length,
      kept: a.kept.length,
      candidates: a.entries.length,
      folded: a.folded,
      shortlist: result.rows.length,
      manual,
    },
    minScore: MIN_SCORE,
    perCategory,
    candidates: a.entries,
    shortlist: result.rows,
    imageFilter: mode,
    excludedForImage: result.excludedForImage,
  });
}

/** 네트워크 없는 보고서(이미지 필터 없음). */
export function buildReport(input: BuildReportInput): WeeklyReport {
  return assemble(input, analyze(input), undefined, "off");
}

/** 후보 목록 입력 후보의 원문 이미지를 탐지한 뒤 하드 필터를 적용한 보고서. */
export async function buildReportWithImages(input: BuildReportWithImagesInput): Promise<WeeklyReport> {
  const a = analyze(input);
  if (!input.imageProbe) return assemble(input, a, undefined, "off");
  const targets = eligibleEntries(a.entries, MIN_SCORE).map((e) => e.candidate);
  const probes = await input.imageProbe.run(targets);
  return assemble(input, a, probes, input.imageProbe.mode === "live" ? "on" : "dry-run");
}
