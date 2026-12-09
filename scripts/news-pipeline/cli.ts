// 실행 진입점: tsx scripts/news-pipeline/cli.ts [--week YYYY-Www] [--top N] [--prev FILE] [--dry-run] [--only a,b] [--out DIR] [--no-image-filter]
// live 수집이고 이미지 필터가 켜져 있으면 <out>/<week>.image-review.html(이미지 검토 시트)도 함께 저장한다.
// --top N 은 후보 목록(shortlist)의 카테고리별 상한이다(기본 8). 전체 후보는 항상 candidates에 저장한다.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { createHttpClient } from "./http";
import { renderImageReview } from "./image-review";
import { createLogger, printSummary } from "./logger";
import { currentWeekKey, periodForWeek } from "./period";
import { probeCandidates } from "./media/probe";
import { staticProbe, type ImageProbe } from "./media/probe-rules";
import { buildReportWithImages, runCollectors, type ImageProbeStage } from "./runner";
import { DEFAULT_PER_CATEGORY } from "./shortlist";
import type { Collector, CollectorDeps, HttpClient, Period } from "./types";

const DEFAULT_OUT = path.join("scripts", "news-pipeline", "out");
const DRY_ENV = { GITHUB_TOKEN: "dry", YOUTUBE_API_KEY: "dry" } as const;
const NOON_KST_BEFORE_END_MS = 12 * 3_600_000 - 1; // 기간 끝(금 23:59:59.999) -> 금 12:00 KST

export interface CliOptions {
  readonly week: string;
  /** 후보 목록의 카테고리별 상한 */
  readonly top: number;
  /** 직전 발행본 URL 목록(JSON 배열) 파일 경로 */
  readonly prev: string | null;
  readonly dryRun: boolean;
  readonly only: readonly string[] | null;
  readonly out: string;
  /** false면(--no-image-filter) 원문 이미지 탐지·하드 필터를 건너뛴다(디버깅용) */
  readonly imageFilter: boolean;
}

class UsageError extends Error {}

export function parseCliArgs(argv: readonly string[], now: Date = new Date()): CliOptions {
  let values;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      strict: true,
      options: {
        week: { type: "string" },
        top: { type: "string" },
        prev: { type: "string" },
        "dry-run": { type: "boolean" },
        only: { type: "string" },
        out: { type: "string" },
        "no-image-filter": { type: "boolean" },
      },
    }));
  } catch (err) {
    throw new UsageError(err instanceof Error ? err.message : String(err));
  }
  const top = values.top === undefined ? DEFAULT_PER_CATEGORY : Number(values.top);
  if (!Number.isInteger(top) || top < 1) throw new UsageError(`--top은 1 이상의 정수여야 합니다: ${values.top}`);
  const week = values.week ?? currentWeekKey(now);
  try {
    periodForWeek(week);
  } catch (err) {
    throw new UsageError(err instanceof Error ? err.message : String(err));
  }
  const only = values.only
    ? values.only.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)
    : null;
  return { week, top, prev: values.prev ?? null, dryRun: values["dry-run"] === true, only, out: values.out ?? DEFAULT_OUT, imageFilter: values["no-image-filter"] !== true };
}

function selectCollectors(all: readonly Collector[], only: readonly string[] | null): Collector[] {
  if (!only) return [...all];
  const known = all.map((c) => c.name.toLowerCase());
  const unknown = only.filter((n) => !known.includes(n));
  if (unknown.length > 0) {
    throw new UsageError(`알 수 없는 수집기: ${unknown.join(", ")} (사용 가능: ${all.map((c) => c.name).join(", ")})`);
  }
  return all.filter((c) => only.includes(c.name.toLowerCase()));
}

/** 직전 발행본 URL 목록(JSON 문자열 배열)을 읽는다. 형식이 틀리면 throw. */
export async function readPreviousUrls(file: string): Promise<string[]> {
  const data: unknown = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(data) || !data.every((u) => typeof u === "string")) {
    throw new Error(`--prev 파일은 URL 문자열 배열(JSON)이어야 합니다: ${file}`);
  }
  return data;
}

/** dry-run: 네트워크 없이 정적 판정만 하고 나머지는 found + dry-run-skipped(결정적). */
function dryRunStage(): ImageProbeStage {
  return {
    mode: "dry-run",
    run: async (cands) =>
      new Map<string, ImageProbe>(
        cands.map((c) => [c.url, staticProbe(c) ?? { status: "found", urls: [], reason: "dry-run-skipped" }] as const),
      ),
  };
}

function imageStage(opts: CliOptions, deps: CollectorDeps): ImageProbeStage | undefined {
  if (!opts.imageFilter) return undefined;
  if (opts.dryRun) return dryRunStage();
  return { mode: "live", run: (cands) => probeCandidates(cands, { http: deps.http, log: deps.log }) };
}

async function loadHttp(dryRun: boolean): Promise<HttpClient> {
  if (!dryRun) return createHttpClient();
  const mod = await import("./fixtures/fixture-http");
  return mod.createFixtureHttp();
}

/** 테스트에서 네트워크 없이 live 경로를 돌리기 위한 주입 지점. 실제 실행에서는 쓰지 않는다. */
export interface MainOverrides {
  readonly http?: HttpClient;
  readonly collectors?: readonly Collector[];
}

export async function main(argv: readonly string[], overrides: MainOverrides = {}): Promise<number> {
  const log = createLogger();
  let opts: CliOptions;
  try {
    opts = parseCliArgs(argv);
  } catch (err) {
    log.error(err instanceof Error ? err.message : String(err));
    return 2;
  }
  const period: Period = periodForWeek(opts.week);
  const now = opts.dryRun ? new Date(period.end.getTime() - NOON_KST_BEFORE_END_MS) : new Date();

  let collectors: Collector[];
  let http: HttpClient;
  try {
    const mod = await import("./collectors/index");
    collectors = selectCollectors(overrides.collectors ?? mod.createCollectors(), opts.only);
    http = overrides.http ?? (await loadHttp(opts.dryRun));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(err instanceof UsageError ? msg : `수집기 또는 픽스처를 불러오지 못했습니다: ${msg}`);
    return err instanceof UsageError ? 2 : 1;
  }

  const deps: CollectorDeps = {
    http,
    env: opts.dryRun ? DRY_ENV : process.env,
    now: () => now,
    log,
  };
  let previousUrls: string[] | undefined;
  if (opts.prev) {
    try {
      previousUrls = await readPreviousUrls(path.resolve(opts.prev));
    } catch (err) {
      log.error(err instanceof Error ? err.message : String(err));
      return 2;
    }
  }
  const output = await runCollectors(collectors, period, deps);
  const report = await buildReportWithImages({ period, output, now, perCategory: opts.top, previousUrls, imageProbe: imageStage(opts, deps) });

  if (output.all.length === 0) log.warn("모든 수집기가 후보를 내지 못했습니다(실패 또는 건너뜀).");
  for (const w of report.warnings) log.warn(w);
  printSummary(report);

  const file = path.resolve(opts.out, `${opts.week}${opts.dryRun ? ".dryrun" : ""}.json`);
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  } catch (err) {
    log.error(`파일 쓰기 실패: ${file} (${err instanceof Error ? err.message : String(err)})`);
    return 1;
  }
  log.info(`저장: ${file}`);
  if (report.imageFilter === "on") {
    const reviewFile = path.resolve(opts.out, `${opts.week}.image-review.html`);
    try {
      await writeFile(reviewFile, renderImageReview(report), "utf8");
    } catch (err) {
      log.error(`파일 쓰기 실패: ${reviewFile} (${err instanceof Error ? err.message : String(err)})`);
      return 1;
    }
    log.info(`이미지 검토 시트: ${reviewFile}`);
  }
  return 0;
}

if (/[\\/]cli\.ts$/.test(process.argv[1] ?? "")) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err: unknown) => {
      createLogger().error(err instanceof Error ? (err.stack ?? err.message) : String(err));
      process.exit(1);
    },
  );
}
