import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { NewsWeek } from "@/lib/news/schema";
import { WeekCardGrid } from "./WeekCardGrid";

afterEach(cleanup);

function week(slug: string, shortLabel: string, count: number): NewsWeek {
  const items = Array.from({ length: count }, (_, i) => ({ id: i + 1, title: `${shortLabel} 소식 ${i + 1}` }));
  return { slug, shortLabel, publishedAt: "2026-12-07", featuredItemId: 1, headlineItemIds: [1], items } as unknown as NewsWeek;
}

const weeks = [week("2026-12-1w", "12월 1주차", 14), week("2026-11-4w", "11월 4주차", 8)];

describe("WeekCardGrid", () => {
  it("최신 주차를 포함해 모든 주차를 받은 순서대로 카드로 보여 준다", () => {
    render(<WeekCardGrid weeks={weeks} />);
    const cards = screen.getAllByTestId("week-card");
    expect(cards).toHaveLength(2);
    expect(cards[0]?.textContent).toContain("12월 1주차 AI뉴스");
    expect(cards[0]?.textContent).toContain("12월 1주차 소식 1");
    expect(cards[0]?.textContent).toContain("총 14개 소식");
    expect(cards[1]?.textContent).toContain("11월 4주차 AI뉴스");
  });

  it("카드는 해당 주차 전체소식으로 이동하고 '최신호' 배지는 붙이지 않는다", () => {
    render(<WeekCardGrid weeks={weeks} />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/news/2026-12-1w", "/news/2026-11-4w"]);
    expect(screen.queryByText("최신호")).toBeNull();
  });
});
