import { describe, expect, it } from "vitest";
import { formatKstDate, kstIsoDate } from "./kst";

describe("kst date", () => {
  it("rolls to the next day after 15:00 UTC", () => {
    expect(kstIsoDate(new Date("2026-12-09T14:59:00Z"))).toBe("2026-12-09");
    expect(kstIsoDate(new Date("2026-12-09T15:00:00Z"))).toBe("2026-12-10");
  });
  it("formats with dots", () => {
    expect(formatKstDate(new Date("2026-12-09T15:00:00Z"))).toBe("2026.12.10");
  });
});
