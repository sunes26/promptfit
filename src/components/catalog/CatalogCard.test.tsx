import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CatalogCard } from "./CatalogCard";

const item: CatalogCardData = {
  slug: "humanizer",
  name: "AI 말투 지우기",
  subtitle: "humanizer",
  category: "글쓰기",
  description: "AI가 쓴 티가 나는 글을 자연스럽게 고쳐요.",
  example: "이 글이 딱딱해. 자연스럽게 고쳐 줘",
  origin: "community",
  sourceLabel: "blader/humanizer · ★ 6.1만",
  license: "MIT",
  tags: [{ label: "Claude 앱", dot: "bg-tool-claude" }],
  href: "https://github.com/blader/humanizer",
  external: true,
  installPrompt: "이 스킬을 설치해 줘: https://github.com/blader/humanizer",
  level: "beginner",
  details: null,
  detailsUrl: "/api/catalog/skills/humanizer",
  searchText: "",
  staleMonths: null,
  similar: [],
  support: null,
  icon: null,
  facets: {},
  stars: 1,
  order: 0,
};

const copy = { exampleLabel: "이럴 때 써요", actionLabel: "설치 방법", tagsLabel: "쓸 수 있는 곳" };

describe("CatalogCard title link", () => {
  it("renders the title as a real link to the item page", () => {
    render(<CatalogCard item={item} copy={copy} onOpen={vi.fn()} pageHref="/skills/humanizer" />);
    expect(screen.getByRole("link", { name: "AI 말투 지우기" })).toHaveAttribute("href", "/skills/humanizer");
    expect(screen.queryByRole("button", { name: "AI 말투 지우기" })).toBeNull();
  });

  it("opens the drawer on a plain left click without navigating", () => {
    const onOpen = vi.fn();
    render(<CatalogCard item={item} copy={copy} onOpen={onOpen} pageHref="/skills/humanizer" />);
    const notPrevented = fireEvent.click(screen.getByRole("link", { name: "AI 말투 지우기" }), { button: 0 });
    expect(onOpen).toHaveBeenCalledWith("humanizer");
    expect(notPrevented).toBe(false);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
    "leaves modified clicks to the browser (%o)",
    (init) => {
      const onOpen = vi.fn();
      render(<CatalogCard item={item} copy={copy} onOpen={onOpen} pageHref="/skills/humanizer" />);
      const notPrevented = fireEvent.click(screen.getByRole("link", { name: "AI 말투 지우기" }), init);
      expect(onOpen).not.toHaveBeenCalled();
      expect(notPrevented).toBe(true);
    },
  );

  it("keeps the drawer button when the item has no page", () => {
    render(<CatalogCard item={item} copy={copy} onOpen={vi.fn()} />);
    expect(screen.getByRole("button", { name: "AI 말투 지우기" })).toBeInTheDocument();
  });

  it("marks the card so an open drawer stays open", () => {
    const { container } = render(<CatalogCard item={item} copy={copy} onOpen={vi.fn()} pageHref="/skills/humanizer" />);
    expect(container.querySelector("article[data-catalog-card]")).not.toBeNull();
  });
});
