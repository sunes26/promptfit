import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { NewsItem, NewsWeek } from "@/lib/news";
import { AdjacentNewsCards } from "./AdjacentNewsCards";
import { NewsDetailHeader } from "./NewsDetailHeader";
import { KeyTakeawayBox } from "./KeyTakeawayBox";
import { NewsDetailBody } from "./NewsDetailBody";
import { buildSummaryText } from "./summary-text";

function item(id: number, title: string): NewsItem {
  return {
    id,
    media: { type: "text", label: "노트", note: "메모" },
    readTime: "1분 컷",
    source: "출처",
    sourceUrl: "https://example.com/article",
    title,
    subtitle: "부제",
    bullets: ["a", "b", "c"],
    body: ["본문"],
  };
}

describe("news detail parts", () => {
  afterEach(cleanup);

  it("buildSummaryText joins title and dashed bullets", () => {
    expect(buildSummaryText("T", ["x", "y"])).toBe("T\n- x\n- y");
  });

  it("renders the key takeaway bullets", () => {
    render(<KeyTakeawayBox bullets={["하나", "둘", "셋"]} />);
    expect(screen.getByRole("heading", { name: "핵심 3줄 요약" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("renders an external source link that opens in a new window", () => {
    const week = { label: "2026년 12월 1주차", publishedAt: "2026-12-07" } as NewsWeek;
    render(<NewsDetailHeader week={week} item={item(1, "제목")} />);
    const link = screen.getByRole("link", { name: /원문 보기/ });
    expect(link).toHaveAttribute("href", "https://example.com/article");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.getAttribute("aria-label")).toContain("새 창");
  });

  it("renders body paragraphs", () => {
    render(<NewsDetailBody paragraphs={["첫째", "둘째"]} />);
    expect(screen.getByRole("heading", { name: "상세 내용" })).toBeInTheDocument();
    expect(screen.getByText("둘째")).toBeInTheDocument();
  });

  it("renders both adjacent cards with links", () => {
    render(<AdjacentNewsCards weekSlug="2026-12-1w" prev={item(1, "앞")} next={item(3, "뒤")} />);
    expect(screen.getByRole("link", { name: /앞/ })).toHaveAttribute("href", "/news/2026-12-1w/1");
    expect(screen.getByRole("link", { name: /뒤/ })).toHaveAttribute("href", "/news/2026-12-1w/3");
  });

  it("omits the previous card at the first item", () => {
    render(<AdjacentNewsCards weekSlug="2026-12-1w" next={item(2, "뒤")} />);
    expect(screen.queryByText("← 이전 소식")).not.toBeInTheDocument();
    expect(screen.getByText("다음 소식 →")).toBeInTheDocument();
  });

  it("omits the next card at the last item", () => {
    render(<AdjacentNewsCards weekSlug="2026-12-1w" prev={item(8, "앞")} />);
    expect(screen.queryByText("다음 소식 →")).not.toBeInTheDocument();
    expect(screen.getByText("← 이전 소식")).toBeInTheDocument();
  });

  it("renders nothing when there are no neighbours", () => {
    const { container } = render(<AdjacentNewsCards weekSlug="2026-12-1w" />);
    expect(container).toBeEmptyDOMElement();
  });
});
