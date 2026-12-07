// 콘솔·스트림 출력은 이 파일에서만 한다.
import type { Logger } from "./types";
import type { WeeklyReport } from "./runner";

export interface Writer {
  write(chunk: string): unknown;
}

export interface LoggerStreams {
  readonly out?: Writer;
  readonly err?: Writer;
}

export function createLogger(streams: LoggerStreams = {}): Logger {
  const err = streams.err ?? process.stderr;
  const line = (prefix: string, msg: string) => void err.write(`${prefix} ${msg}\n`);
  return {
    info: (msg) => line("[info]", msg),
    warn: (msg) => line("[warn]", msg),
    error: (msg) => line("[error]", msg),
  };
}

const TOP_SHOWN = 10;

/** 소스별 건수·스킵 사유·상위 후보를 표준 출력에 표로 보여 준다. */
export function printSummary(report: WeeklyReport, out: Writer = process.stdout): void {
  const lines: string[] = [];
  lines.push(`== ${report.weekKey} (${report.period.start} ~ ${report.period.end}) ==`);
  lines.push("수집기별 결과");
  for (const s of report.perSource) {
    const note = s.skipped ? `  건너뜀: ${s.skipped}` : "";
    const warn = s.warnings.length > 0 ? `  경고 ${s.warnings.length}건` : "";
    lines.push(`  ${s.collector.padEnd(16)} ${String(s.count).padStart(4)}건${note}${warn}`);
  }
  const d = Object.entries(report.dropped)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  lines.push(`제외: ${d || "없음"}`);
  const t = report.totals;
  lines.push(`수집 ${t.collected} -> 중복 제거 후 ${t.afterDedupe} -> 필터 통과 ${t.kept} -> 상위 ${t.top}`);
  lines.push(`상위 ${Math.min(TOP_SHOWN, report.top.length)}개`);
  for (const r of report.top.slice(0, TOP_SHOWN)) {
    lines.push(`  ${String(r.rank).padStart(2)}. [${r.score.total}] ${r.candidate.title} (${r.candidate.source})`);
    lines.push(`      ${r.candidate.url}`);
  }
  out.write(`${lines.join("\n")}\n`);
}
