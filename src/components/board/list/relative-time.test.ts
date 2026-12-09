import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./relative-time";

const NOW = "2026-12-09T12:00";

describe("formatRelativeTime", () => {
  it("1시간 미만은 방금 전", () => {
    expect(formatRelativeTime("2026-12-09T11:30", NOW)).toBe("방금 전");
    expect(formatRelativeTime("2026-12-09T12:00", NOW)).toBe("방금 전");
  });
  it("같은 날은 시간 단위", () => {
    expect(formatRelativeTime("2026-12-09T10:00", NOW)).toBe("2시간 전");
    expect(formatRelativeTime("2026-12-09T07:00", NOW)).toBe("5시간 전");
    expect(formatRelativeTime("2026-12-09T09:41", NOW)).toBe("2시간 전");
  });
  it("전날은 어제(23시간 전이라도)", () => {
    expect(formatRelativeTime("2026-12-08T23:30", NOW)).toBe("어제");
    expect(formatRelativeTime("2026-12-08T08:00", NOW)).toBe("어제");
  });
  it("이틀 이상은 N일 전", () => {
    expect(formatRelativeTime("2026-12-07T20:00", NOW)).toBe("2일 전");
    expect(formatRelativeTime("2026-12-02T09:00", NOW)).toBe("7일 전");
  });
  it("미래 글은 '방금 전' 대신 날짜(MM.DD)로 표기한다", () => {
    expect(formatRelativeTime("2026-12-09T12:30", NOW)).toBe("12.09");
    expect(formatRelativeTime("2026-12-20T09:00", NOW)).toBe("12.20");
  });
  it("형식이 틀리면 오류", () => {
    expect(() => formatRelativeTime("어제", NOW)).toThrow();
  });
});
