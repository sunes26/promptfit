import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS } from "@/lib/progress";
import { buildProgressExport, progressExportFilename } from "./export-progress";

describe("학습 기록 내려받기", () => {
  const now = new Date("2026-12-09T10:00:00Z");

  it("표지와 시각을 붙여 기록을 그대로 담는다", () => {
    expect(buildProgressExport(EMPTY_PROGRESS, now)).toEqual({
      app: "promptfit",
      exportedAt: "2026-12-09T10:00:00.000Z",
      progress: EMPTY_PROGRESS,
    });
  });

  it("파일 이름에 날짜를 넣는다", () => {
    expect(progressExportFilename(now)).toBe("promptfit-learning-record-2026-12-09.json");
  });
});
