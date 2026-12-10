import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { NewsCard } from "./NewsCard";
import { NewsDetailHeader } from "./detail/NewsDetailHeader";
import type { NewsItem, NewsWeek } from "@/lib/news";

afterEach(cleanup);

const week = { label: "2026년 12월 1주차", publishedAt: "2026-12-07" } as NewsWeek;

function item(creditUrl: string): NewsItem {
  return {
    id: 1,
    title: "제목",
    subtitle: "부제",
    source: "보도자료",
    sourceUrl: "https://example.com/article",
    bullets: ["a", "b", "c"],
    media: { type: "image", src: "/images/news/t/a.png", alt: "예시", width: 800, height: 450, credit: "SCSP", creditUrl },
  } as unknown as NewsItem;
}

const card = (value: NewsItem, summaryOnly = false) => (
  <NewsCard weekSlug="2026-12-1w" item={value} bookmarked={false} onToggleBookmark={() => {}} summaryOnly={summaryOnly} />
);

describe("이미지 출처 표기", () => {
  it("이미지 출처가 기사 원문과 다르면 카드와 상세에 '이미지:' 링크를 함께 보여 준다", () => {
    const value = item("https://example.org/report.pdf");
    for (const ui of [card(value), <NewsDetailHeader key="d" week={week} item={value} />]) {
      const { container } = render(ui);
      expect(container.textContent).toContain("이미지: SCSP");
      expect(screen.getByRole("link", { name: /이미지 출처: SCSP/ })).toHaveAttribute("href", "https://example.org/report.pdf");
      cleanup();
    }
  });

  it("원문과 같거나 이미지를 숨긴 요약 보기에서는 따로 표기하지 않는다", () => {
    for (const ui of [card(item("https://example.com/article")), card(item("https://example.org/report.pdf"), true)]) {
      const { container } = render(ui);
      expect(container.textContent).not.toContain("이미지:");
      cleanup();
    }
  });
});
