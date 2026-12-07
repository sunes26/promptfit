import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathnameMock = vi.hoisted(() => vi.fn<() => string>());
vi.mock("next/navigation", () => ({ usePathname: () => pathnameMock() }));

import { NavLinks } from "./NavLinks";

const ITEMS = [
  { href: "/courses", label: "학습 코스" },
  { href: "/guides", label: "AI 도구 가이드" },
] as const;

describe("NavLinks", () => {
  afterEach(cleanup);

  it("marks the exact match as current", () => {
    pathnameMock.mockReturnValue("/courses");
    render(<NavLinks items={ITEMS} />);
    expect(screen.getByRole("link", { name: "학습 코스" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "AI 도구 가이드" })).not.toHaveAttribute("aria-current");
  });

  it("matches by prefix for nested routes", () => {
    pathnameMock.mockReturnValue("/guides/chatgpt/intro");
    render(<NavLinks items={ITEMS} />);
    expect(screen.getByRole("link", { name: "AI 도구 가이드" })).toHaveAttribute("aria-current", "page");
  });

  it("does not match similar prefixes", () => {
    pathnameMock.mockReturnValue("/courses-extra");
    render(<NavLinks items={ITEMS} />);
    expect(screen.getByRole("link", { name: "학습 코스" })).not.toHaveAttribute("aria-current");
  });

  it("renders the badge visually while keeping the link name and adding a description", () => {
    pathnameMock.mockReturnValue("/news/2026-12-1w/1");
    render(<NavLinks items={[{ href: "/news", label: "최신 소식", badge: "NEW" }]} />);
    const link = screen.getByRole("link", { name: "최신 소식" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveAccessibleDescription("새 메뉴");
    expect(screen.getByText("NEW")).toHaveAttribute("aria-hidden", "true");
  });
});
