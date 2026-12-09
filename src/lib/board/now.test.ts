import { afterEach, describe, expect, it, vi } from "vitest";
import { currentBoardNow } from "./now";

afterEach(() => {
  vi.useRealTimers();
});

describe("currentBoardNow", () => {
  it("주어진 시각(ms)을 KST 'YYYY-MM-DDTHH:mm'로 바꾼다", () => {
    expect(currentBoardNow(Date.parse("2026-12-09T03:00:00Z"))).toBe("2026-12-09T12:00");
  });

  it("UTC 15:00 이후는 KST 다음 날로 넘어간다", () => {
    expect(currentBoardNow(Date.parse("2026-12-09T15:30:45Z"))).toBe("2026-12-10T00:30");
    expect(currentBoardNow(Date.parse("2026-12-31T14:59:59Z"))).toBe("2026-12-31T23:59");
  });

  it("인자가 없으면 실제 현재 시각을 쓴다", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-05T00:07:30Z"));
    expect(currentBoardNow()).toBe("2027-01-05T09:07");
  });
});
