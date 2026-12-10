import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { NewsItem, NewsWeek } from "@/lib/news";
import { NewsDetailHeader } from "./NewsDetailHeader";

describe("NewsDetailHeader", () => {
  it("발행일을 <time datetime>으로 감싸고 보이는 글자는 그대로 둔다", () => {
    const week = { label: "2026년 12월 1주차", publishedAt: "2026-12-07" } as NewsWeek;
    const item = { id: 1, readTime: "1분 컷", source: "출처", sourceUrl: "https://example.com/a", title: "제목", subtitle: "부제", media: { type: "text", label: "", note: "" } } as NewsItem;
    const { container } = render(<NewsDetailHeader week={week} item={item} />);
    const time = container.querySelector("time");
    expect(time).not.toBeNull();
    expect(time).toHaveAttribute("datetime", "2026-12-07");
    expect(time).toHaveTextContent("2026.12.07");
    expect(container.textContent).toContain("출처: 출처 · 발행일 2026.12.07");
  });
});

describe("NewsDetailHeader 읽기 시간", () => {
  it("'1분 컷' 문구를 보여 주지 않는다", () => {
    const week = { label: "2026년 12월 1주차", publishedAt: "2026-12-07" } as NewsWeek;
    const item = { id: 1, readTime: "1분 컷", source: "출처", sourceUrl: "https://example.com/a", title: "제목", subtitle: "부제", media: { type: "text", label: "", note: "" } } as NewsItem;
    const { container } = render(<NewsDetailHeader week={week} item={item} />);
    expect(container.textContent).not.toContain("분 컷");
  });
});
