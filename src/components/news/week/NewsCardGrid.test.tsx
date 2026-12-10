import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { NewsCardGrid } from "@/components/news/week/NewsCardGrid";
import type { NewsItem } from "@/lib/news/schema";

afterEach(cleanup);

function imageItem(id: number): NewsItem {
  return {
    id,
    title: `제목 ${id}`,
    subtitle: "부제",
    readTime: "3분",
    source: "출처",
    bullets: ["a", "b", "c"],
    media: {
      type: "image",
      src: `/images/news/test/item-${id}.png`,
      alt: "예시",
      width: 1300,
      height: 800,
      credit: "예시 출처",
      creditUrl: "https://example.com/a",
    },
  } as unknown as NewsItem;
}

describe("NewsCardGrid 이미지 우선순위", () => {
  it("첫 카드 이미지만 eager + fetchpriority high, 나머지는 lazy", () => {
    render(
      <NewsCardGrid
        weekSlug="2026-12-1w"
        items={[imageItem(1), imageItem(2), imageItem(3)]}
        bookmarkedIds={new Set()}
        onToggleBookmark={() => {}}
      />,
    );
    const cards = screen.getAllByTestId("news-card");
    const imgs = cards.map((c) => c.querySelector("img"));
    expect(imgs[0]).toHaveAttribute("loading", "eager");
    expect(imgs[0]).toHaveAttribute("fetchpriority", "high");
    for (const img of imgs.slice(1)) {
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img).not.toHaveAttribute("fetchpriority", "high");
    }
  });
});

describe("NewsCardGrid 읽기 시간", () => {
  it("카드에 'N분' 읽기 시간 문구를 보여 주지 않는다", () => {
    render(<NewsCardGrid weekSlug="2026-12-1w" items={[imageItem(1)]} bookmarkedIds={new Set()} onToggleBookmark={() => {}} />);
    expect(screen.getByTestId("news-card").textContent).not.toContain("3분");
  });
});
