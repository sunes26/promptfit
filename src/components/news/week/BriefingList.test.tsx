import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { NewsItem } from "@/lib/news/schema";
import { BriefingList } from "./BriefingList";

afterEach(cleanup);

const item = { id: 7, title: "제목", subtitle: "부제", readTime: "2분 컷", source: "예시 매체", bullets: ["a"] } as unknown as NewsItem;

describe("BriefingList", () => {
  it("읽기 시간 문구 없이 출처만 보여 준다", () => {
    render(<BriefingList weekSlug="2026-12-1w" items={[item]} bookmarkedIds={new Set()} onToggleBookmark={() => {}} />);
    const list = screen.getByTestId("briefing-list");
    expect(list.textContent).not.toContain("분 컷");
    expect(list.textContent).toContain("출처: 예시 매체");
  });
});
