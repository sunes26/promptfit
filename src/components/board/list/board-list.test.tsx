import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BoardEmpty } from "./BoardEmpty";
import { BoardListView } from "./BoardListView";
import { BoardMoreLink } from "./BoardMoreLink";
import { BoardPagination, pageWindow } from "./BoardPagination";
import { BoardSide } from "./BoardSide";
import { BoardSortRow } from "./BoardSortRow";
import { BoardTable } from "./BoardTable";
import { BoardTabs } from "./BoardTabs";
import { makePost } from "./fixtures";

const COUNTS = { all: 120, question: 40, prompt: 30, tips: 20, showcase: 15, chat: 15 } as const;
const QUERY = { category: "all", sort: "latest", page: 1 } as const;
const NOW = "2026-12-09T12:00";

const notice = makePost({ id: 1, category: "notice", title: "공지 글", author: "프롬핏 운영팀", likes: 0 });
const solved = makePost({ id: 2, title: "해결된 질문" });
const open = makePost({ id: 3, title: "열린 질문", commentCount: 0 });
const tip = makePost({ id: 4, category: "tips", title: "팁 글" });

describe("BoardTabs", () => {
  it("탭은 링크이고 선택 탭만 aria-current=page", () => {
    render(<BoardTabs active="question" sort="popular" counts={COUNTS} />);
    const nav = screen.getByRole("navigation", { name: "게시판 분류" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(6);
    const current = links.filter((l) => l.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain("질문");
    // 정렬은 유지, page는 쿼리에 없음
    expect(current[0].getAttribute("href")).toBe("/board?category=question&sort=popular");
    expect(links[0].getAttribute("href")).toBe("/board?sort=popular");
  });

  it("개수는 실제 값으로 표시한다", () => {
    render(<BoardTabs active="all" sort="latest" counts={COUNTS} />);
    expect(screen.getByText("120")).toBeTruthy();
    expect(screen.getByText("40")).toBeTruthy();
  });
});

describe("BoardSortRow", () => {
  it("정렬 링크는 분류를 유지하고 page를 붙이지 않는다", () => {
    render(<BoardSortRow total={1284} category="tips" sort="latest" />);
    expect(screen.getByText("전체 1,284개")).toBeTruthy();
    expect(screen.getByRole("link", { name: "인기순" }).getAttribute("href")).toBe(
      "/board?category=tips&sort=popular",
    );
    expect(screen.getByRole("link", { name: "최신순" }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("link", { name: "댓글 많은 순" }).getAttribute("href")).toBe(
      "/board?category=tips&sort=comments",
    );
  });
});

describe("BoardTable", () => {
  it("시맨틱 표: caption과 col 머리글, 공지가 먼저", () => {
    render(<BoardTable notices={[notice]} posts={[solved, open]} now={NOW} />);
    expect(screen.getByRole("table", { hidden: true, name: "게시글 목록" })).toBeTruthy();
    expect(screen.getAllByRole("columnheader", { hidden: true }).map((h) => h.textContent)).toEqual([
      "분류",
      "제목",
      "글쓴이",
      "날짜",
      "조회",
      "추천",
    ]);
    const rows = screen.getAllByRole("row", { hidden: true });
    expect(rows[1].textContent).toContain("공지 글");
    expect(rows[1].textContent).toContain("–");
    expect(rows[2].textContent).toContain("해결된 질문");
  });

  it("해결 칩은 없고, 제목은 글 링크", () => {
    render(<BoardTable notices={[]} posts={[solved, open, tip]} now={NOW} />);
    expect(screen.queryByText("해결")).toBeNull();
    const link = screen.getByRole("link", { name: "해결된 질문", hidden: true });
    expect(link.getAttribute("href")).toBe("/board/2");
  });

  it("운영진 글에만 글쓴이 칸에 '운영진' 배지", () => {
    const staff = makePost({ id: 30, title: "운영진 글", author: "프롬핏운영자", isStaff: true });
    const member = makePost({ id: 31, title: "회원 글", author: "운영자흉내", isStaff: false });
    render(<BoardTable notices={[]} posts={[staff, member]} now={NOW} />);
    const rows = screen.getAllByRole("row", { hidden: true });
    expect(within(rows[1]).getByText("운영진")).toBeTruthy();
    expect(within(rows[2]).queryByText("운영진")).toBeNull();
  });

  it("댓글 수가 0이면 숫자를 숨긴다", () => {
    render(<BoardTable notices={[]} posts={[open]} now={NOW} />);
    expect(screen.queryByLabelText(/댓글 \d+개/)).toBeNull();
  });

  it("날짜 칸은 주입한 now 기준으로 같은 날은 HH:mm, 아니면 MM.DD", () => {
    const today = makePost({ id: 20, postedAt: "2026-12-09T09:41" });
    const older = makePost({ id: 21, postedAt: "2026-12-01T10:00" });
    const { rerender } = render(<BoardTable notices={[]} posts={[today, older]} now={NOW} />);
    const rows = screen.getAllByRole("row", { hidden: true });
    expect(rows[1].textContent).toContain("09:41");
    expect(rows[2].textContent).toContain("12.01");
    rerender(<BoardTable notices={[]} posts={[today, older]} now="2026-12-10T09:00" />);
    expect(screen.getAllByRole("row", { hidden: true })[1].textContent).toContain("12.09");
  });
});

describe("BoardPagination", () => {
  it("현재 페이지 표시와 링크 href", () => {
    render(
      <BoardPagination query={{ category: "question", sort: "popular", page: 2 }} page={2} pageCount={4} />,
    );
    const nav = screen.getByRole("navigation", { name: "페이지 이동" });
    const current = within(nav).getByRole("link", { current: "page" });
    expect(current.textContent).toBe("2");
    expect(within(nav).getByRole("link", { name: "3페이지" }).getAttribute("href")).toBe(
      "/board?category=question&sort=popular&page=3",
    );
    expect(within(nav).getByRole("link", { name: "1페이지" }).getAttribute("href")).toBe(
      "/board?category=question&sort=popular",
    );
    expect(within(nav).getByText("‹ 이전").getAttribute("href")).toBe(
      "/board?category=question&sort=popular",
    );
    expect(within(nav).getByText("다음 ›").getAttribute("href")).toBe(
      "/board?category=question&sort=popular&page=3",
    );
  });

  it("첫 페이지엔 이전, 마지막엔 다음이 없다", () => {
    const { rerender } = render(<BoardPagination query={QUERY} page={1} pageCount={3} />);
    expect(screen.queryByText("‹ 이전")).toBeNull();
    expect(screen.getByText("다음 ›")).toBeTruthy();
    rerender(<BoardPagination query={QUERY} page={3} pageCount={3} />);
    expect(screen.queryByText("다음 ›")).toBeNull();
  });

  it("한 페이지뿐이면 렌더하지 않는다", () => {
    const { container } = render(<BoardPagination query={QUERY} page={1} pageCount={1} />);
    expect(container.firstChild).toBeNull();
  });

  it("페이지 번호는 최대 10개 묶음", () => {
    expect(pageWindow(1, 25)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(pageWindow(11, 25)).toHaveLength(10);
    expect(pageWindow(21, 25)).toEqual([21, 22, 23, 24, 25]);
  });
});

describe("BoardMoreLink", () => {
  it("다음 페이지로 가는 링크", () => {
    const result = { notices: [], posts: [open], total: 30, page: 1, pageCount: 3, hasMore: true };
    render(<BoardMoreLink query={QUERY} result={result} />);
    expect(screen.getByRole("link", { name: "게시글 더 보기" }).getAttribute("href")).toBe("/board?page=2");
  });

  it("마지막 첫 페이지면 아무것도 그리지 않는다", () => {
    const result = { notices: [], posts: [open], total: 1, page: 1, pageCount: 1, hasMore: false };
    const { container } = render(<BoardMoreLink query={QUERY} result={result} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("BoardListView", () => {
  it("빈 결과는 안내문만 보여 준다", () => {
    const result = { notices: [], posts: [], total: 0, page: 1, pageCount: 1, hasMore: false };
    render(
      <BoardListView query={{ ...QUERY, category: "chat" }} result={result} counts={COUNTS} now={NOW} />,
    );
    expect(screen.getByText("아직 이 분류에 올라온 글이 없어요.")).toBeTruthy();
    expect(screen.queryByRole("table", { hidden: true })).toBeNull();
  });

  it("글이 있으면 표와 모바일 목록 둘 다 만든다(CSS로 전환)", () => {
    const result = { notices: [notice], posts: [solved], total: 1, page: 1, pageCount: 1, hasMore: false };
    render(<BoardListView query={QUERY} result={result} counts={COUNTS} now={NOW} />);
    expect(screen.getByRole("table", { hidden: true })).toBeTruthy();
    expect(screen.getAllByText("공지 글")).toHaveLength(2);
  });
});

describe("BoardEmpty", () => {
  it("문구", () => {
    render(<BoardEmpty />);
    expect(screen.getByText(/올라온 글이 없어요/)).toBeTruthy();
  });
});

describe("BoardSide", () => {
  it("인기글 번호 목록과 답변 대기 질문의 상대 시간", () => {
    const waiting = makePost({ id: 9, title: "답변 대기", commentCount: 0, postedAt: "2026-12-09T10:00" });
    render(<BoardSide popular={[solved, tip]} unanswered={[waiting]} now="2026-12-09T12:00" />);
    const popular = screen.getByRole("heading", { name: "이번 주 많이 읽은 글" }).closest("section")!;
    expect(within(popular).getAllByRole("listitem")).toHaveLength(2);
    expect(within(popular).getAllByText(/조회 1,204 · 댓글 14/)).toHaveLength(2);
    expect(screen.getByText("답변 0 · 2시간 전")).toBeTruthy();
    expect(screen.getByRole("link", { name: "답변 대기" }).getAttribute("href")).toBe("/board/9");
  });

  it("목록이 비면 빈 상태 문구를 보여 준다", () => {
    render(<BoardSide popular={[]} unanswered={[]} now="2026-12-09T12:00" />);
    expect(screen.getByText("아직 답을 기다리는 질문이 없어요")).toBeTruthy();
    expect(screen.getByText("이번 주에 많이 읽힌 글이 아직 없어요")).toBeTruthy();
  });

  it("이용 안내 박스에는 링크가 없다", () => {
    render(<BoardSide popular={[]} unanswered={[]} now="2026-12-09T12:00" />);
    expect(screen.getByText("글 쓰기 전에")).toBeTruthy();
    expect(screen.getByText(/전체 이용 규칙 보기/).closest("a")).toBeNull();
  });
});
