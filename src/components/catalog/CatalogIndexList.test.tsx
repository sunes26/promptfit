import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CatalogIndexList } from "./CatalogIndexList";

function make(slug: string, name: string, subtitle: string, category: string): CatalogCardData {
  return { slug, name, subtitle, category } as CatalogCardData;
}

const items = [
  make("b-one", "둘째", "second", "개발"),
  make("a-one", "첫째", "first", "글쓰기"),
  make("b-two", "셋째", "", "개발"),
];

describe("CatalogIndexList", () => {
  it("is a collapsed details with the count in its summary", () => {
    const { container } = render(
      <CatalogIndexList items={items} categories={["글쓰기", "개발"]} basePath="/skills" kindLabel="스킬" />,
    );
    const details = container.querySelector("details")!;
    expect(details.open).toBe(false);
    expect(screen.getByText("전체 스킬 목록 보기 (3개)")).toBeInTheDocument();
  });

  it("links every item to its page, grouped by category in catalog order", () => {
    render(<CatalogIndexList items={items} categories={["글쓰기", "개발"]} basePath="/mcp" kindLabel="MCP" />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/mcp/a-one", "/mcp/b-one", "/mcp/b-two"]);
    const groups = screen.getAllByRole("group").filter((g) => g.tagName === "DIV");
    expect(groups.map((g) => g.getAttribute("aria-label"))).toEqual(["글쓰기", "개발"]);
    expect(within(groups[1]!).getAllByRole("link")).toHaveLength(2);
    expect(links[0]).toHaveTextContent("첫째");
    expect(links[0]).toHaveTextContent("first");
  });

  it("does not mutate its inputs and skips empty categories", () => {
    const frozen = Object.freeze([...items]);
    render(<CatalogIndexList items={frozen} categories={Object.freeze(["글쓰기", "없음", "개발"])} basePath="/skills" kindLabel="스킬" />);
    expect(screen.queryByText("없음")).toBeNull();
  });
});
