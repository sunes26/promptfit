import { describe, expect, it } from "vitest";
import { unsubscribeCopy } from "./copy";

const NOW = new Date("2026-12-10T03:00:00Z");

describe("unsubscribeCopy receipt", () => {
  it("members get the channel label", () => {
    expect(unsubscribeCopy("done", "content", NOW).receipt).toBe("프롬핏 · 2026.12.10 · 새 코스·가이드 알림 수신 거부 처리 완료");
  });
  it("guests get the news briefing label", () => {
    expect(unsubscribeCopy("done", "newsletter", NOW).receipt).toBe("프롬핏 · 2026.12.10 · 뉴스 브리핑 수신 거부 처리 완료");
  });
  it("no receipt before it is done", () => {
    expect(unsubscribeCopy("ready", "news", NOW).receipt).toBeUndefined();
    expect(unsubscribeCopy("error", "newsletter", NOW).receipt).toBeUndefined();
  });
});
