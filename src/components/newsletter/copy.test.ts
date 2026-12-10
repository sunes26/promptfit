import { describe, expect, it } from "vitest";
import { confirmCopy } from "./copy";

const NOW = new Date("2026-12-10T03:00:00Z");

describe("confirmCopy receipt", () => {
  it("shows sender, KST date and result only once the consent is processed", () => {
    expect(confirmCopy("done", NOW).receipt).toBe("프롬핏 · 2026.12.10 · 뉴스 브리핑 수신 동의 처리 완료");
    for (const s of ["ready", "working", "invalid", "error"] as const) expect(confirmCopy(s, NOW).receipt).toBeUndefined();
  });
});
