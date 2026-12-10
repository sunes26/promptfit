import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

// next/form은 앱 라우터 문맥이 필요하다. 여기서는 일반 form으로 바꿔 마크업만 본다.
vi.mock("next/form", () => ({
  default: ({ children, action, ...rest }: { children: React.ReactNode; action: string }) => (
    <form action={action} {...rest}>
      {children}
    </form>
  ),
}));

import { BoardHead } from "./BoardHead";
import { BoardListView } from "./BoardListView";
import { BoardSearchEmpty } from "./BoardSearchEmpty";
import { BoardSortRow } from "./BoardSortRow";
import { BoardTabs } from "./BoardTabs";
import { makePost } from "./fixtures";

const COUNTS = { all: 120, question: 40, prompt: 30, tips: 20, showcase: 15, chat: 15 } as const;
const NOW = "2026-12-09T12:00";

describe("BoardHead 검색", () => {
  it("GET /board 검색 폼이고 q 이름의 입력에 현재 검색어를 채운다", () => {
    render(<BoardHead q="프롬프트 표" />);
    const form = screen.getByRole("search", { name: "게시글 검색" });
    expect(form.getAttribute("action")).toBe("/board");
    const input = within(form).getByRole("searchbox", { name: "게시글 검색어" }) as HTMLInputElement;
    expect(input.name).toBe("q");
    expect(input.value).toBe("프롬프트 표");
    expect(input.maxLength).toBe(50);
    expect(input.disabled).toBe(false);
    expect(within(form).getByRole("button", { name: "검색" })).toBeTruthy();
  });

  it("검색 중이 아니면 칸이 비어 있다", () => {
    render(<BoardHead />);
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
  });
});

describe("검색 중인 탭·정렬", () => {
  it("탭은 검색어를 유지하고 분류별 전체 글 수는 숨긴다", () => {
    render(<BoardTabs active="all" sort="latest" q="엑셀" counts={COUNTS} />);
    const links = within(screen.getByRole("navigation", { name: "게시판 분류" })).getAllByRole("link");
    expect(links[1].getAttribute("href")).toBe("/board?q=%EC%97%91%EC%85%80&category=question");
    expect(screen.queryByText("120")).toBeNull();
  });

  it("결과 수와 검색 지우기 링크, 정렬 링크도 검색어를 유지한다", () => {
    render(<BoardSortRow total={23} category="tips" sort="latest" q="엑셀" />);
    expect(screen.getByText(/검색 결과 23개/).textContent).toBe("‘엑셀’ 검색 결과 23개");
    expect(screen.getByRole("link", { name: "검색 지우기" }).getAttribute("href")).toBe(
      "/board?category=tips",
    );
    expect(screen.getByRole("link", { name: "인기순" }).getAttribute("href")).toBe(
      "/board?q=%EC%97%91%EC%85%80&category=tips&sort=popular",
    );
  });
});

describe("검색 결과 없음", () => {
  const empty = { notices: [], posts: [], total: 0, page: 1, pageCount: 1, hasMore: false };

  it("검색어로 결과가 없으면 검색용 빈 화면", () => {
    render(
      <BoardListView
        query={{ category: "all", sort: "latest", page: 1, q: "미드저니 v7" }}
        result={empty}
        counts={COUNTS}
        now={NOW}
      />,
    );
    expect(screen.getByText("‘미드저니 v7’에 맞는 글이 없어요.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "검색 지우고 전체 글 보기" }).getAttribute("href")).toBe(
      "/board",
    );
    expect(screen.queryByText("아직 이 분류에 올라온 글이 없어요.")).toBeNull();
  });

  it("요청 한도에 걸리면 기다릴 시간을 알린다", () => {
    render(<BoardSearchEmpty q="x" retryAfter={42} />);
    expect(screen.getByRole("alert").textContent).toContain("42초 뒤에 다시 검색해 주세요.");
  });

  it("결과가 있으면 표에 글이 나온다", () => {
    const post = makePost({ id: 9, title: "엑셀 표 프롬프트" });
    render(
      <BoardListView
        query={{ category: "all", sort: "latest", page: 1, q: "엑셀" }}
        result={{ ...empty, posts: [post], total: 1 }}
        counts={COUNTS}
        now={NOW}
      />,
    );
    expect(screen.getAllByRole("link", { name: /엑셀 표 프롬프트/ }).length).toBeGreaterThan(0);
  });
});
