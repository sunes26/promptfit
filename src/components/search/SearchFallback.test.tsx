import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { SearchFallback } from "./SearchFallback";
import { SEARCH_PLACEHOLDER } from "./layout-constants";

describe("SearchFallback", () => {
  it("자바스크립트 없이도 보내는 검색 폼을 그린다", () => {
    render(<SearchFallback />);
    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("action", "/search");
    expect(form).toHaveAttribute("method", "get");
    const input = screen.getByRole("searchbox", { name: "검색" });
    expect(input).toHaveAttribute("name", "q");
    expect(input).toHaveAttribute("type", "search");
  });

  it("검색창 안내 글은 모든 검색 범위(강의, 가이드, 템플릿, 스킬, MCP)를 알린다", () => {
    expect(SEARCH_PLACEHOLDER).toBe("강의, 가이드, 템플릿, 스킬, MCP 검색");
    render(<SearchFallback />);
    expect(screen.getByRole("searchbox")).toHaveAttribute("placeholder", SEARCH_PLACEHOLDER);
  });

  it("안내 화면(많이 찾는 말)은 그리지 않는다 — Suspense 바깥에서 서버가 따로 그린다", () => {
    render(<SearchFallback />);
    expect(screen.queryByRole("heading", { name: "많이 찾는 말" })).not.toBeInTheDocument();
  });

  it("서버 HTML에 입력창이 들어 있다", () => {
    const html = renderToString(<SearchFallback />);
    expect(html).toMatch(/<form[^>]*role="search"[^>]*action="\/search"/);
    expect(html).toContain('name="q"');
  });
});
