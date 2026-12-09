// 실행 진입점: tsx scripts/news-pipeline/media/cli.ts --week YYYY-Www [--top N(선택, 기본 전부)] [--out DIR] [--dry-run]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { createLogger } from "../logger";
import { createHttpClient } from "../http";
import { currentWeekKey, periodForWeek } from "../period";
import { createBinaryClient } from "./binary-http";
import { collectMedia } from "./collect-media";
import { mediaReportSchema, type MediaReportInput } from "./report-rows";
import { printMediaSummary } from "./summary";
import type { MediaDeps } from "./types";

const DEFAULT_OUT = path.join("scripts", "news-pipeline", "out");

export interface MediaCliOptions {
  readonly week: string;
  /** 처리할 항목 수 상한. null이면 입력 보고서의 항목 전부 */
  readonly top: number | null;
  readonly dryRun: boolean;
  readonly out: string;
}

class UsageError extends Error {}
class InputError extends Error {}

export function parseMediaArgs(argv: readonly string[], now: Date = new Date()): MediaCliOptions {
  let values;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      strict: true,
      options: { week: { type: "string" }, top: { type: "string" }, out: { type: "string" }, "dry-run": { type: "boolean" } },
    }));
  } catch (err) {
    throw new UsageError(err instanceof Error ? err.message : String(err));
  }
  const top = values.top === undefined ? null : Number(values.top);
  if (top !== null && (!Number.isInteger(top) || top < 1)) throw new UsageError(`--top은 1 이상의 정수여야 합니다: ${values.top}`);
  const week = values.week ?? currentWeekKey(now);
  try {
    periodForWeek(week);
  } catch (err) {
    throw new UsageError(err instanceof Error ? err.message : String(err));
  }
  return { week, top, dryRun: values["dry-run"] === true, out: values.out ?? DEFAULT_OUT };
}

async function readReport(opts: MediaCliOptions): Promise<MediaReportInput> {
  const candidates = [path.resolve(opts.out, `${opts.week}.json`), ...(opts.dryRun ? [path.resolve(opts.out, `${opts.week}.dryrun.json`)] : [])];
  for (const file of candidates) {
    let text: string;
    try {
      text = await readFile(file, "utf8");
    } catch {
      continue;
    }
    const parsed = mediaReportSchema.safeParse(JSON.parse(text));
    if (!parsed.success) throw new InputError(`리포트 형식이 올바르지 않습니다: ${file}`);
    return parsed.data;
  }
  throw new InputError(`입력 리포트가 없습니다: ${candidates[0]}\n먼저 npm run news:collect -- --week ${opts.week} 를 실행하세요.`);
}

async function makeDeps(opts: MediaCliOptions, dir: string, log: ReturnType<typeof createLogger>): Promise<MediaDeps> {
  if (!opts.dryRun) return { http: createHttpClient(), binary: createBinaryClient(), log, now: () => new Date(), dir };
  const fx = await import("../fixtures/media-fixtures");
  return { http: fx.createMediaFixtureHttp(), binary: fx.createMediaFixtureBinary(), log, now: () => new Date(), dir };
}

export async function main(argv: readonly string[]): Promise<number> {
  const log = createLogger();
  let opts: MediaCliOptions;
  try {
    opts = parseMediaArgs(argv);
  } catch (err) {
    log.error(err instanceof Error ? err.message : String(err));
    return 2;
  }
  let report: MediaReportInput;
  try {
    report = await readReport(opts);
  } catch (err) {
    log.error(err instanceof InputError ? err.message : `리포트를 읽지 못했습니다: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }
  const dir = path.resolve(opts.out, "media", opts.dryRun ? `${opts.week}.dryrun` : opts.week);
  const manifest = await collectMedia(report, await makeDeps(opts, dir, log), { ...(opts.top === null ? {} : { top: opts.top }), maxImagesPerCandidate: 1 });
  printMediaSummary(report, manifest, opts.top, log);
  const file = path.join(dir, "manifest.json");
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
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
