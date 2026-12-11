import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathnameMock = vi.hoisted(() => vi.fn<() => string>());
vi.mock("next/navigation", () => ({ usePathname: () => pathnameMock() }));

import { MobileTabBar, shouldShowTabBar } from "./MobileTabBar";

describe("shouldShowTabBar", () => {
  it("shows on the four hub pages", () => {
    for (const path of ["/courses", "/guides", "/prompts", "/me", "/guides/"]) {
      expect(shouldShowTabBar(path)).toBe(true);
    }
  });

  it("shows on the 내 프롬프트 list but not on a vault detail", () => {
    expect(shouldShowTabBar("/me/prompts")).toBe(true);
    expect(shouldShowTabBar("/me/prompts/")).toBe(true);
    expect(shouldShowTabBar("/me/prompts/new")).toBe(false);
  });

  it("hides on home, detail and lesson pages", () => {
    for (const path of ["/", "/courses/basics", "/courses/basics/intro", "/guides/chatgpt", "/search", null]) {
      expect(shouldShowTabBar(path)).toBe(false);
    }
  });
});

describe("MobileTabBar", () => {
  afterEach(cleanup);

  it("renders four tabs and marks the current hub", () => {
    pathnameMock.mockReturnValue("/prompts");
    render(<MobileTabBar />);
    const nav = screen.getByRole("navigation", { name: "아래 탭" });
    expect(nav.querySelectorAll("a")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "템플릿" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "내 학습" })).toHaveAttribute("href", "/me");
  });

  it("renders nothing on a lesson page", () => {
    pathnameMock.mockReturnValue("/courses/basics/intro");
    const { container } = render(<MobileTabBar />);
    expect(container).toBeEmptyDOMElement();
  });
});
