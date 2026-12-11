import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BoardSearchState } from "@/lib/search/board-results";
import type { SearchHit } from "@/lib/search/options";
import { SearchNoResults } from "./SearchNoResults";
import { SearchResults, type TypeFilter } from "./SearchResults";

afterEach(cleanup);

const HITS: SearchHit[] = [
  {
    id: "l1",
    type: "lesson",
    title: "회의록을 표로",
    description: "",
    tools: [],
    url: "/a",
    verified: null,
    snippet: "",
  },
  {
    id: "p1",
    type: "prompt",
    title: "회의록 정리",
    description: "",
    tools: [],
    url: "/b",
    verified: null,
    snippet: "",
  },
];

const BOARD_READY: BoardSearchState = {
  status: "ready",
  total: 4,
  items: [
    {
      id: 7,
      href: "/board/7",
      category: "질문",
      title: "회의록 요약",
      snippet: "회의록",
      author: "새내기",
      commentCount: 4,
      date: "12.06",
    },
  ],
};

function renderResults(board: BoardSearchState, filter: TypeFilter = "all", hits = HITS) {
  const onFilterChange = vi.fn();
  render(
    <SearchResults
      query="회의록"
      highlight="회의록"
      hits={hits}
      suggestions={[]}
      filter={filter}
      onFilterChange={onFilterChange}
      board={board}
    />,
  );
  return onFilterChange;
}

function chipLabels(): string[] {
  const group = screen.getByRole("group", { name: "유형으로 좁히기" });
  return within(group)
    .getAllByRole("button")
    .map((b) => b.textContent ?? "");
}

describe("SearchResults + 게시판", () => {
  it("게시판 칩은 맨 끝이고 전체 수에 게시판 글 수를 더한다", () => {
    renderResults(BOARD_READY);
    expect(chipLabels()).toEqual(["전체 6", "강의 1", "가이드 0", "템플릿 1", "스킬 0", "MCP 0", "게시판 4"]);
    expect(screen.getByRole("heading", { level: 2, name: /^검색어/ })).toHaveTextContent(
      "검색어 '회의록' · 6개",
    );
  });

  it("게시판 묶음은 다른 결과 묶음 뒤에 온다", () => {
    renderResults(BOARD_READY);
    const groups = screen
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-labelledby") ?? "")
      .filter((id) => id.startsWith("result-"));
    expect(groups).toEqual(["result-lesson", "result-prompt", "result-board"]);
  });

  it("게시판 칩을 누르면 board 필터로 바뀌고, 고르면 게시판 묶음만 보인다", async () => {
    const onFilterChange = renderResults(BOARD_READY);
    await userEvent.click(screen.getByRole("button", { name: "게시판 4" }));
    expect(onFilterChange).toHaveBeenCalledWith("board");
    cleanup();
    renderResults(BOARD_READY, "board");
    expect(screen.queryByRole("region", { name: /강의/ })).toBeNull();
    expect(screen.getByRole("region", { name: "게시판 4개" })).toBeInTheDocument();
  });

  it("다른 유형을 고르면 게시판 묶음은 숨긴다", () => {
    renderResults(BOARD_READY, "lesson");
    expect(screen.queryByRole("region", { name: /게시판/ })).toBeNull();
  });

  it("게시판을 못 쓰면 칩과 묶음을 모두 숨기고 나머지는 그대로", () => {
    renderResults({ status: "unavailable" });
    expect(chipLabels()).toEqual(["전체 2", "강의 1", "가이드 0", "템플릿 1", "스킬 0", "MCP 0"]);
    expect(screen.queryByRole("region", { name: /게시판/ })).toBeNull();
    expect(screen.getByRole("region", { name: "강의 1개" })).toBeInTheDocument();
  });

  it("불러오는 중이면 게시판 칩은 숫자 없이 잠그고 자리만 잡는다", () => {
    renderResults({ status: "loading" });
    expect(screen.getByRole("button", { name: "게시판" })).toBeDisabled();
    expect(screen.getByRole("region", { name: "게시판" })).toBeInTheDocument();
  });

  it("게시판 0개면 칩을 잠그고 회색 안내 상자를 보여 준다", () => {
    renderResults({ status: "ready", total: 0, items: [] });
    expect(screen.getByRole("button", { name: "게시판 0" })).toBeDisabled();
    expect(screen.getByRole("region", { name: "게시판 0개" })).toHaveTextContent("아직 없어요");
  });

  it("다른 결과가 0개여도 게시판 결과만으로 그린다", () => {
    renderResults(BOARD_READY, "all", []);
    expect(screen.getByRole("heading", { level: 2, name: /^검색어/ })).toHaveTextContent(
      "검색어 '회의록' · 4개",
    );
    expect(screen.getByRole("region", { name: "게시판 4개" })).toBeInTheDocument();
  });
});

describe("SearchNoResults + 게시판에 물어보기", () => {
  it("askBoard면 3단계에 게시판에 질문하기(주요 버튼)를 보여 준다", () => {
    render(<SearchNoResults query="미드저니 v7" suggestions={[]} suggestionCount={0} askBoard />);
    expect(screen.getByText("게시판에 물어보기")).toBeInTheDocument();
    expect(screen.getByText(/게시판 글에도 없었어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "게시판에 질문하기" })).toHaveAttribute("href", "/board/write");
  });

  it("askBoard가 아니면 3단계가 없다", () => {
    render(<SearchNoResults query="미드저니 v7" suggestions={[]} suggestionCount={0} />);
    expect(screen.queryByText("게시판에 물어보기")).toBeNull();
  });
});
