// manifest 요약을 logger로 출력한다(후보별 채택 건수, 건너뜀 사유, 라이선스 경고).
import { reportRows, type MediaReportInput } from "./report-rows";
import type { Logger } from "../types";
import { LICENSE_NOTICE, type MediaManifest } from "./types";

export function printMediaSummary(report: MediaReportInput, manifest: MediaManifest, top: number | null, log: Logger): void {
  log.info(`== ${manifest.weekKey} 미디어 수집 ==`);
  const rows = reportRows(report);
  for (const row of rows.slice(0, top ?? rows.length)) {
    const url = row.candidate.url;
    const mine = manifest.items.filter((i) => i.candidateUrl === url);
    const images = mine.filter((i) => i.kind === "image").length;
    const videos = mine.filter((i) => i.kind === "video-embed").length;
    log.info(`${String(row.rank).padStart(2)}. 이미지 ${images} / 영상 임베드 ${videos}  ${row.candidate.title}`);
  }
  const images = manifest.items.filter((i) => i.kind === "image").length;
  log.info(`합계: 이미지 ${images}장, 영상 임베드 ${manifest.items.length - images}건, 건너뜀 ${manifest.skipped.length}건`);
  for (const s of manifest.skipped) log.info(`  건너뜀: ${s.url} -> ${s.reason}`);
  const unverified = manifest.items.filter((i) => i.licenseStatus === "unverified").length;
  log.warn(`${LICENSE_NOTICE} (미확인 ${unverified}/${manifest.items.length}건)`);
}
