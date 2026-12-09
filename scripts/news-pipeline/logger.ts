// 콘솔·스트림 출력은 이 파일에서만 한다.
import type { Logger } from "./types";
import { VIDEO_ONLY_HINT, type WeeklyReport } from "./runner";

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

const SHORTLIST_SHOWN = 15;

/** 소스별 건수·스킵 사유·경고·후보 목록 상위를 표준 출력에 보여 준다. */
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
  lines.push(
    `수집 ${t.collected} -> 중복 제거 후 ${t.afterDedupe} -> 필터 통과 ${t.kept} -> 묶은 뒤 후보 ${t.candidates}(접힘 ${t.folded}) -> 후보 목록 ${t.shortlist}`,
  );
  for (const w of report.warnings) lines.push(`경고: ${w}`);
  if (report.imageFilter !== "off") {
    const kept = report.shortlist.filter((r) => r.needsImageSearch && r.imageProbe?.status !== "video-only").length;
    const label = report.imageFilter === "dry-run" ? " [dry-run: 탐지 생략]" : "";
    lines.push(`이미지 없음으로 제외 ${report.excludedForImage.length}건(중요 표시로 유지 ${kept}건)${label}`);
    for (const x of report.excludedForImage) {
      lines.push(`  제외 #${x.rank} ${x.title} -> ${x.reason}${x.detail ? ` (${x.detail})` : ""}`);
    }
  }
  const videoOnly = report.shortlist.filter((r) => r.imageProbe?.status === "video-only");
  if (videoOnly.length > 0) {
    lines.push(`영상만 있음 ${videoOnly.length}건: ${VIDEO_ONLY_HINT}`);
    for (const r of videoOnly) lines.push(`  영상만 #${r.rank} ${r.candidate.title} -> ${(r.imageProbe?.videoUrls ?? []).join(" ")}`);
  }
  lines.push(
    `후보 목록(하한 ${report.minScore}점, 카테고리별 ${report.perCategory}건) 상위 ${Math.min(SHORTLIST_SHOWN, report.shortlist.length)}개`,
  );
  for (const r of report.shortlist.slice(0, SHORTLIST_SHOWN)) {
    const tags = [
      r.group === "unknown" ? "미분류" : r.group,
      ...(r.isNewTech ? ["신기술"] : []),
      ...(r.manual ? ["수동"] : []),
      ...(r.imageProbe?.status === "video-only" ? ["영상만"] : r.needsImageSearch ? ["이미지 필요"] : []),
    ];
    lines.push(
      `  ${String(r.rank).padStart(3)}. [${r.score.total}] ${r.candidate.title} (${r.candidate.source}) {${tags.join(",")}}`,
    );
    lines.push(`       ${r.candidate.url}`);
  }
  out.write(`${lines.join("\n")}\n`);
}
