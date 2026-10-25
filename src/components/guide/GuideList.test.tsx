import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GuideList, type GuideGroup } from "./GuideList";

afterEach(cleanup);

const GROUPS: GuideGroup[] = [
  {
    tool: "chatgpt",
    description: "설명 하나",
    items: [{ slug: "a", title: "첫 가이드", level: "beginner", lastVerified: "2026-10-20" }],
  },
  {
    tool: "claude",
    description: "설명 둘",
    items: [{ slug: "b", title: "둘째 가이드", level: "intermediate", lastVerified: "2026-10-19" }],
  },
];

describe("GuideList", () => {
  it("renders numbered rows with links and dates", () => {
    render(<GuideList groups={GROUPS} />);
    expect(screen.getByRole("link", { name: /첫 가이드/ }).getAttribute("href")).toBe("/guides/chatgpt/a");
    expect(screen.getByText("1.1")).toBeTruthy();
    expect(screen.getByText("2.1")).toBeTruthy();
    expect(screen.getByText("2026.10.19")).toBeTruthy();
  });

  it("filters by tool tab", () => {
    render(<GuideList groups={GROUPS} />);
    fireEvent.click(screen.getByRole("button", { name: "Claude" }));
    expect(screen.queryByText("첫 가이드")).toBeNull();
    expect(screen.getByText("둘째 가이드")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Claude" }).getAttribute("aria-pressed")).toBe("true");
  });
});
