// 실행 진입점: tsx scripts/news-pipeline/cli.ts [--week YYYY-Www] [--top N] [--dry-run] [--only a,b] [--out DIR]
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { createHttpClient } from "./http";
import { createLogger, printSummary } from "./logger";
import { currentWeekKey, periodForWeek } from "./period";
import { buildReport, runCollectors } from "./runner";
import type { Collector, CollectorDeps, HttpClient, Period } from "./types";

const DEFAULT_TOP = 25;
const DEFAULT_OUT = path.join("scripts", "news-pipeline", "out");
const DRY_ENV = { GITHUB_TOKEN: "dry", YOUTUBE_API_KEY: "dry" } as const;
const NOON_KST_BEFORE_END_MS = 12 * 3_600_000 - 1; // 기간 끝(금 23:59:59.999) -> 금 12:00 KST

export interface CliOptions {
  readonly week: string;
  readonly top: number;
  readonly dryRun: boolean;
  readonly only: readonly string[] | null;
  readonly out: string;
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
        "dry-run": { type: "boolean" },
        only: { type: "string" },
        out: { type: "string" },
      },
    }));
  } catch (err) {
    throw new UsageError(err instanceof Error ? err.message : String(err));
  }
  const top = values.top === undefined ? DEFAULT_TOP : Number(values.top);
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
  return { week, top, dryRun: values["dry-run"] === true, only, out: values.out ?? DEFAULT_OUT };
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

async function loadHttp(dryRun: boolean): Promise<HttpClient> {
  if (!dryRun) return createHttpClient();
  const mod = await import("./fixtures/fixture-http");
  return mod.createFixtureHttp();
}

export async function main(argv: readonly string[]): Promise<number> {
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
    collectors = selectCollectors(mod.createCollectors(), opts.only);
    http = await loadHttp(opts.dryRun);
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
  const output = await runCollectors(collectors, period, deps);
  const report = buildReport({ period, output, now, topN: opts.top });

  if (output.all.length === 0) log.warn("모든 수집기가 후보를 내지 못했습니다(실패 또는 건너뜀).");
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
