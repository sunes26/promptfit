import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { getLatestWeek, newsWeekPath } from "@/lib/news";
import { LatestIssueCard } from "./LatestIssueCard";
import { NewsNoticeBar } from "./NewsNoticeBar";

const week = getLatestWeek();

afterEach(() => vi.restoreAllMocks());

describe("LatestIssueCard", () => {
  it("헤드라인 3개와 나머지 개수를 보여 준다", () => {
    render(<LatestIssueCard week={week} />);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(week.headlineItemIds.length);
    const rest = week.items.length - week.headlineItemIds.length;
    expect(screen.getByText(`+ 외 ${rest}개 소식 더 수록됨`)).toBeTruthy();
    expect(screen.getByText(`총 ${week.items.length}개 소식`)).toBeTruthy();
  });

  it("링크는 하나이고 주간 페이지로 간다", () => {
    render(<LatestIssueCard week={week} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe(newsWeekPath(week.slug));
  });

  it("이전 주차 영역이 없다", () => {
    render(<LatestIssueCard week={week} />);
    expect(screen.queryByText(/이전 주차/)).toBeNull();
    expect(screen.getAllByText("AI TREND")).toHaveLength(1);
  });
});

describe("NewsNoticeBar", () => {
  it("최신 주차에서 파생한 문구를 보여 준다", () => {
    render(<NewsNoticeBar week={week} />);
    expect(screen.getByText("NOTICE")).toBeTruthy();
    expect(screen.getByText(new RegExp(`${week.items.length}건의 핵심 소식`))).toBeTruthy();
  });
});
