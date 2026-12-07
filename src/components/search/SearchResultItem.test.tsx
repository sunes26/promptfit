import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SearchHit } from "@/lib/search/options";
import { SearchResultItem } from "./SearchResultItem";

const base: SearchHit = {
  id: "skill:humanizer",
  type: "skill",
  title: "사람처럼 다듬기",
  description: "AI 티 나는 글을 다듬어 줘요.",
  tools: ["claude"],
  url: "/skills/humanizer",
  verified: "2026-07-01",
  snippet: "AI 티 나는 글을 다듬어 줘요.",
};

describe("SearchResultItem 유형 표시", () => {
  it("스킬 결과는 '스킬' 이름표와 항목 페이지 링크를 보여 준다", () => {
    render(<SearchResultItem hit={base} query="다듬" />);
    expect(screen.getByText("스킬")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/skills/humanizer");
  });

  it("MCP 결과는 'MCP' 이름표를 보여 준다", () => {
    render(<SearchResultItem hit={{ ...base, id: "mcp:notion", type: "mcp", url: "/mcp/notion", tools: [] }} query="노션" />);
    expect(screen.getByText("MCP")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/mcp/notion");
  });
});
