import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GuideList, type GuideGroup } from "./GuideList";

afterEach(cleanup);

const GROUPS: GuideGroup[] = [
  {
    id: "chatgpt",
    description: "설명 하나",
    items: [{ slug: "a", title: "첫 가이드", level: "beginner", lastVerified: "2026-10-20", time: "약 15분" }],
  },
  {
    id: "claude",
    description: "설명 둘",
    items: [{ slug: "b", title: "둘째 가이드", level: "intermediate", lastVerified: "2026-10-19" }],
  },
  {
    id: "basics",
    description: "설명 셋",
    items: [{ slug: "glossary", title: "AI 용어 사전", level: "beginner", lastVerified: "2026-10-18" }],
  },
];

describe("GuideList", () => {
  it("renders rows with links, dates and reading time", () => {
    render(<GuideList groups={GROUPS} />);
    expect(screen.getByRole("link", { name: /첫 가이드/ }).getAttribute("href")).toBe("/guides/chatgpt/a");
    expect(screen.getByRole("heading", { level: 3, name: "ChatGPT" })).toBeTruthy();
    expect(screen.getByText("2026.10.19")).toBeTruthy();
    expect(screen.getByText("약 15분")).toBeTruthy();
  });

  it("renders the time only for guides that have one", () => {
    render(<GuideList groups={GROUPS} />);
    expect(screen.queryByText(/분$/, { selector: "span" })?.textContent).toBe("약 15분");
  });

  it("filters by tool tab", () => {
    render(<GuideList groups={GROUPS} />);
    fireEvent.click(screen.getByRole("button", { name: "Claude" }));
    expect(screen.queryByText("첫 가이드")).toBeNull();
    expect(screen.getByText("둘째 가이드")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Claude" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows the basics group as AI 기초 with its own path", () => {
    render(<GuideList groups={GROUPS} />);
    expect(screen.getByRole("button", { name: "AI 기초" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /AI 용어 사전/ }).getAttribute("href")).toBe("/guides/basics/glossary");
  });
});
