import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WeekFeed } from "@/components/news/week/WeekFeed";
import { getLatestWeek } from "@/lib/news";

vi.mock("@/components/news/media/NewsMediaView", () => ({
  NewsMediaView: () => <div data-testid="media" />,
}));

const week = getLatestWeek();

function setup() {
  return render(<WeekFeed weekSlug={week.slug} items={week.items} />);
}

describe("WeekFeed", () => {
  it("카드를 소식 수만큼 그리고 상세 링크가 맞다", () => {
    setup();
    expect(screen.getAllByTestId("news-card")).toHaveLength(week.items.length);
    const first = week.items[0];
    const link = screen.getAllByRole("link", { name: new RegExp(first.title.slice(0, 5)) })[0];
    expect(link.getAttribute("href")).toBe(`/news/${week.slug}/${first.id}`);
  });

  it("북마크 초기값은 #01, #03이고 눌러서 바꾼다", () => {
    setup();
    const pressed = screen.getAllByRole("button", { pressed: true }).filter((b) => /북마크/.test(b.getAttribute("aria-label") ?? ""));
    expect(pressed).toHaveLength(2);
    const target = screen.getAllByRole("button", { name: /^북마크 추가/ })[0];
    fireEvent.click(target);
    expect(target.getAttribute("aria-pressed")).toBe("true");
    expect(target.getAttribute("aria-label")).toMatch(/^북마크 해제/);
  });

  it("3줄 요약만 보기는 미디어를 숨기고 끄면 돌아온다", () => {
    setup();
    expect(screen.getAllByTestId("media")).toHaveLength(week.items.length);
    const toggle = screen.getByRole("button", { name: "3줄 요약만 보기" });
    fireEvent.click(toggle);
    expect(screen.queryAllByTestId("media")).toHaveLength(0);
    expect(screen.queryByText(week.items[0].subtitle)).toBeNull();
    expect(screen.getByText(week.items[0].bullets[0])).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.getAllByTestId("media")).toHaveLength(week.items.length);
  });

  it("브리핑 리스트로 바꾸고 다시 카드로 돌아온다", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "브리핑 리스트" }));
    const list = screen.getByTestId("briefing-list");
    expect(within(list).getAllByRole("listitem").length).toBeGreaterThanOrEqual(week.items.length);
    expect(screen.queryAllByTestId("news-card")).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "카드 피드" }));
    expect(screen.getAllByTestId("news-card")).toHaveLength(week.items.length);
  });

  it("카드마다 소식 링크는 하나이고 북마크 버튼은 링크 밖에 있어 눌러도 href가 안 바뀐다", () => {
    setup();
    const cards = screen.getAllByTestId("news-card");
    for (const card of cards) {
      // 이미지 출처가 원문과 다른 카드에는 외부 출처 링크가 하나 더 있다.
      const links = within(card).getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("/"));
      expect(links).toHaveLength(1);
      const btn = within(card).getByRole("button");
      expect(links[0].contains(btn)).toBe(false);
    }
    const link = within(cards[1]).getByRole("link", { name: /상세 페이지 보기/ });
    const href = link.getAttribute("href");
    fireEvent.click(within(cards[1]).getByRole("button"));
    expect(link.getAttribute("href")).toBe(href);
    expect(href).toBe(`/news/${week.slug}/${week.items[1].id}`);
  });

  it("브리핑 리스트 행도 링크 하나만 둔다", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "브리핑 리스트" }));
    const list = screen.getByTestId("briefing-list");
    for (const row of within(list).getAllByRole("listitem")) {
      expect(within(row).getAllByRole("link")).toHaveLength(1);
    }
  });
});
