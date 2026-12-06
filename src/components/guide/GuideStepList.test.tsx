import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GuideStepList, type GuideStepItem } from "./GuideStepList";

afterEach(cleanup);

const ITEMS: GuideStepItem[] = [
  {
    slug: "start",
    title: "처음 시작하기",
    description: "계정을 만들고 첫 질문을 보내요.",
    level: "beginner",
    lastVerified: "2026-10-20",
    time: "약 10분",
  },
  {
    slug: "files",
    title: "파일 올려 묻기",
    description: "문서를 올려 요약을 받아요.",
    level: "intermediate",
    lastVerified: "2026-10-18",
  },
];

describe("GuideStepList", () => {
  it("numbers guides in order and links each one", () => {
    render(<GuideStepList group="claude" items={ITEMS} />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/guides/claude/start", "/guides/claude/files"]);
    expect(screen.getByText("01")).toBeTruthy();
    expect(screen.getByText("02")).toBeTruthy();
    expect(screen.getByText("계정을 만들고 첫 질문을 보내요.")).toBeTruthy();
  });

  it("shows the reading time only when the guide has one", () => {
    render(<GuideStepList group="claude" items={ITEMS} />);
    const [first, second] = screen.getAllByRole("link");
    expect(first.textContent).toContain("약 10분");
    expect(second.textContent).not.toContain("분");
    expect(second.textContent).toContain("2026.10.18");
  });
});
