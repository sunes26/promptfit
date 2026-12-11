import MiniSearch from "minisearch";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BoardSearchState } from "@/lib/search/board-results";
import { SEARCH_OPTIONS, type SearchDoc } from "@/lib/search/options";

let urlQuery = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/search",
  useSearchParams: () => new URLSearchParams(urlQuery ? { q: urlQuery } : {}),
}));

const index = new MiniSearch<SearchDoc>(SEARCH_OPTIONS);
index.addAll([
  {
    id: "l1",
    type: "lesson",
    title: "회의록을 표로 정리하기",
    description: "",
    tools: [],
    url: "/a",
    text: "회의록",
  },
]);
vi.mock("./useSearchIndex", () => ({
  useSearchIndex: () => ({ state: { status: "ready", index }, load: () => {} }),
}));

let board: BoardSearchState = { status: "idle" };
vi.mock("./useBoardSearch", () => ({ useBoardSearch: () => board }));

import { SearchPage } from "./SearchPage";

const READY: BoardSearchState = {
  status: "ready",
  total: 2,
  items: [
    {
      id: 3,
      href: "/board/3",
      category: "질문",
      title: "미드저니 v7 써 봤어요",
      snippet: "",
      author: "새내기",
      commentCount: 0,
      date: "12.06",
    },
  ],
};

beforeEach(() => {
  urlQuery = "";
  board = { status: "idle" };
});
afterEach(cleanup);

describe("SearchPage + 게시판", () => {
  it("다른 결과가 있으면 게시판을 못 써도 결과를 그대로 보여 준다", () => {
    urlQuery = "회의록";
    board = { status: "unavailable" };
    render(<SearchPage />);
    expect(screen.getByRole("region", { name: "강의 1개" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /게시판/ })).toBeNull();
  });

  it("다른 결과가 0개이고 게시판을 찾는 중이면 아직 0개라고 하지 않는다", () => {
    urlQuery = "미드저니";
    board = { status: "loading" };
    render(<SearchPage />);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("검색 중이에요.");
    expect(screen.queryByText("이렇게 해 보세요")).toBeNull();
  });

  it("다른 결과가 0개여도 게시판 글이 있으면 게시판 결과를 보여 준다", () => {
    urlQuery = "미드저니";
    board = READY;
    render(<SearchPage />);
    expect(screen.getByRole("region", { name: "게시판 2개" })).toBeInTheDocument();
  });

  it("전체 0개면 3단계 게시판에 물어보기를 보여 준다", () => {
    urlQuery = "미드저니";
    board = { status: "ready", total: 0, items: [] };
    render(<SearchPage />);
    expect(screen.getByText("게시판에 물어보기")).toBeInTheDocument();
  });

  it("전체 0개인데 게시판을 못 쓰면 3단계 없이 기존 안내만", () => {
    urlQuery = "미드저니";
    board = { status: "unavailable" };
    render(<SearchPage />);
    expect(screen.getByText("이렇게 해 보세요")).toBeInTheDocument();
    expect(screen.queryByText("게시판에 물어보기")).toBeNull();
  });
});
