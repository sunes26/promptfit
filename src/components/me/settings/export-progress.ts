import type { ProgressState } from "@/lib/progress";

/** 내려받는 파일 안에 담는 모양. 어느 버전에서 만든 파일인지 알 수 있게 표지를 붙인다. */
export interface ProgressExport {
  app: "promptfit";
  exportedAt: string;
  progress: ProgressState;
}

export function buildProgressExport(progress: ProgressState, now: Date = new Date()): ProgressExport {
  return { app: "promptfit", exportedAt: now.toISOString(), progress };
}

export function progressExportFilename(now: Date = new Date()): string {
  return `promptfit-learning-record-${now.toISOString().slice(0, 10)}.json`;
}

/** 브라우저에서 파일로 저장한다. 서버로 보내지 않는다. */
export function downloadProgress(progress: ProgressState, now: Date = new Date()): void {
  const body = JSON.stringify(buildProgressExport(progress, now), null, 2);
  const url = URL.createObjectURL(new Blob([body], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = progressExportFilename(now);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
