import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BoardSearchItem } from "@/lib/search/board-results";
import { BoardResults } from "./BoardResults";

afterEach(cleanup);

function item(id: number, over: Partial<BoardSearchItem> = {}): BoardSearchItem {
  return {
    id,
    href: `/board/${id}`,
    category: "프롬프트 공유",
    title: `회의록을 표로 뽑는 프롬프트 ${id}`,
    snippet: "… 매주 회의록 정리가 귀찮아서 …",
    author: "김과장",
    commentCount: 9,
    date: "12.08",
    ...over,
  };
}

describe("BoardResults", () => {
  it("결과가 있으면 그룹 제목·최근 글 수·카드·모두 보기 링크를 그린다", () => {
    render(
      <BoardResults
        query="회의록"
        state={{ status: "ready", total: 4, items: [item(1), item(2), item(3)] }}
      />,
    );
    const group = screen.getByRole("region", { name: "게시판 4개" });
    expect(within(group).getByText("최근 글 3개")).toBeInTheDocument();
    const links = within(group).getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links[0]).toHaveAttribute("href", "/board/1");
    expect(links[0]).toHaveAttribute("data-result");
    const more = within(group).getByRole("link", { name: /모두 보기/ });
    expect(more).toHaveAttribute("href", `/board?q=${encodeURIComponent("회의록")}`);
    expect(more).toHaveTextContent("게시판에서 '회의록' 글 4개 모두 보기");
  });

  it("카드에 글 종류(회색 글자)·작성자·댓글 수·날짜가 있고 검색어를 <mark>로 강조한다", () => {
    render(<BoardResults query="회의록" state={{ status: "ready", total: 1, items: [item(1)] }} />);
    const card = screen.getAllByRole("link")[0];
    expect(within(card).getByText("프롬프트 공유")).toHaveClass("text-text-tertiary");
    expect(card).toHaveTextContent("김과장");
    expect(card).toHaveTextContent("댓글 9");
    expect(card).toHaveTextContent("12.08");
    const marks = card.querySelectorAll("mark");
    expect(marks.length).toBe(2);
    expect(marks[0]).toHaveTextContent("회의록");
  });

  it("글 내용에 HTML이 있어도 글자로만 그린다", () => {
    const evil = '<img src=x onerror="alert(1)">회의록';
    const { container } = render(
      <BoardResults
        query="회의록"
        state={{
          status: "ready",
          total: 1,
          items: [item(1, { title: evil, snippet: evil, author: "<b>x</b>" })],
        }}
      />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container).toHaveTextContent('<img src=x onerror="alert(1)">회의록');
  });

  it("0개면 회색 상자와 게시판에 질문하기 링크", () => {
    render(<BoardResults query="체이닝" state={{ status: "ready", total: 0, items: [] }} />);
    const group = screen.getByRole("region", { name: "게시판 0개" });
    expect(group).toHaveTextContent("게시판에는 '체이닝' 글이 아직 없어요");
    expect(within(group).getByRole("link", { name: "게시판에 질문하기" })).toHaveAttribute(
      "href",
      "/board/write",
    );
  });

  it("불러오는 중에는 자리만 잡아 둔다", () => {
    render(<BoardResults query="회의록" state={{ status: "loading" }} />);
    const group = screen.getByRole("region", { name: "게시판" });
    expect(within(group).getByRole("status")).toHaveTextContent("게시판 글을 찾는 중이에요.");
    expect(within(group).queryByRole("link")).toBeNull();
  });

  it("쓸 수 없거나 검색 전이면 아무것도 그리지 않는다", () => {
    for (const status of ["unavailable", "idle"] as const) {
      const { container } = render(<BoardResults query="회의록" state={{ status }} />);
      expect(container).toBeEmptyDOMElement();
      cleanup();
    }
  });
});
