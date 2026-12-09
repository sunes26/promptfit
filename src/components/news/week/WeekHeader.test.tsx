import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { NewsWeek } from "@/lib/news/schema";
import { WeekHeader } from "./WeekHeader";

const week = {
  label: "2026년 12월 1주차",
  shortLabel: "12월 1주차",
  title: "제목",
  publishedAt: "2026-12-07",
  period: { start: "2026-11-30", end: "2026-12-06" },
  readMinutes: 5,
  items: [{}, {}],
} as unknown as NewsWeek;

describe("WeekHeader", () => {
  it("발행일과 수집 기간을 <time datetime>으로 감싸고 보이는 글자는 그대로 둔다", () => {
    const { container } = render(<WeekHeader week={week} />);
    const times = [...container.querySelectorAll("time")].map((t) => t.getAttribute("datetime"));
    expect(times).toEqual(["2026-12-07", "2026-11-30", "2026-12-06"]);
    expect(container.textContent).toContain("발행일: 2026.12.07 (월) · 총 2개 소식");
    expect(container.textContent).toContain("수집 기간: 2026.11.30 ~ 2026.12.06");
  });
});
