import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { getLatestWeek, newsWeekPath } from "@/lib/news";
import { LatestIssueCard } from "./LatestIssueCard";
import { NewsNoticeBar } from "./NewsNoticeBar";
import { SubscribeBand } from "./SubscribeBand";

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

describe("SubscribeBand", () => {
  it("제출해도 네트워크 호출이 없다", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { container } = render(<SubscribeBand />);
    const input = screen.getByLabelText("이메일 주소");
    fireEvent.change(input, { target: { value: "a@b.com" } });
    const submit = fireEvent.submit(container.querySelector("form")!);
    expect(submit).toBe(false); // preventDefault 호출됨
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("구독 문구를 보여 준다", () => {
    render(<SubscribeBand />);
    expect(screen.getByText("무료 뉴스레터 구독")).toBeTruthy();
    expect(screen.getByText("18,400명")).toBeTruthy();
  });
});
