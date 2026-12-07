import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { getSkillItems } from "@/lib/catalog";
import { CatalogBrowser, PAGE_SIZE } from "./CatalogBrowser";

const PROPS = {
  heading: <h1>스킬</h1>,
  groups: [],
  sorts: [{ value: "popular" as const, label: "추천 순" }],
  search: { id: "q", label: "스킬 찾기", placeholder: "검색" },
  copy: { exampleLabel: "이럴 때 써요", actionLabel: "설치 방법", tagsLabel: "쓸 수 있는 곳" },
  itemBasePath: "/skills",
  detailLabel: "스킬",
};

afterEach(() => vi.unstubAllGlobals());

describe("CatalogBrowser pagination", () => {
  const items = getSkillItems();

  it("names each numbered button by its visible number and marks the current one", () => {
    expect(items.length).toBeGreaterThan(PAGE_SIZE);
    render(<CatalogBrowser {...PROPS} items={items} />);
    const nav = screen.getByRole("navigation", { name: "페이지 이동" });
    const one = Array.from(nav.querySelectorAll("button")).find((b) => b.textContent === "1")!;
    const two = Array.from(nav.querySelectorAll("button")).find((b) => b.textContent === "2")!;
    expect(one).not.toHaveAttribute("aria-label");
    expect(one).toHaveAttribute("aria-current", "page");
    expect(two).not.toHaveAttribute("aria-label");
    expect(two).not.toHaveAttribute("aria-current");
    expect(two).toHaveAccessibleName("2");
  });

  it("keeps the previous and next arrow labels", () => {
    render(<CatalogBrowser {...PROPS} items={items} />);
    expect(screen.getAllByRole("button", { name: "다음 페이지" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: "이전 페이지" }).length).toBeGreaterThan(0);
  });
});

describe("CatalogBrowser search text loading", () => {
  it("warms up on focus, then does not refetch on keystrokes after a failure", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<CatalogBrowser {...PROPS} items={getSkillItems()} />);
    const input = screen.getByRole("searchbox", { name: "스킬 찾기" });
    fireEvent.focus(input);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // 실패 응답이 상태에 반영될 때까지 기다린다
    await screen.findByRole("searchbox", { name: "스킬 찾기" });
    await new Promise((r) => setTimeout(r, 0));
    for (const value of ["a", "ab", "abc"]) fireEvent.change(input, { target: { value } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fetches on the first keystroke when focus never happened", () => {
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    render(<CatalogBrowser {...PROPS} items={getSkillItems()} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "스킬 찾기" }), { target: { value: "a" } });
    expect(fetchMock).toHaveBeenCalledWith("/api/catalog/search/skills", expect.anything());
  });
});
