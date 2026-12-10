import fs from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACTION_ACTIVE } from "./detail/action-styles";
import { BoardMobileList } from "./list/BoardMobileList";
import { BoardSide, WritingNotice } from "./list/BoardSide";
import { BoardTableRow } from "./list/BoardTableRow";
import { makePost } from "./list/fixtures";
import { LoginLink } from "./detail/LoginLink";
import { ReportButton } from "./detail/ReportButton";
import { BodyField } from "./write/BodyField";
import { EditorToolbar } from "./write/EditorToolbar";

vi.mock("@/app/board/actions", () => ({ reportAction: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/board/7" }));

afterEach(cleanup);

const css = fs.readFileSync(path.join(__dirname, "../../app/globals.css"), "utf8");

function token(name: string): string {
  const hex = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, "i"))?.[1];
  if (!hex) throw new Error(`토큰 --color-${name} 없음`);
  return hex;
}

function luminance(hex: string): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const WHITE = token("bg-page");
const SURFACE = token("bg-surface");
const ACCENT_WEAK = token("accent-weak");

/** 클래스 문자열에서 `text-accent`(strong 아님) 토큰이 단독으로 쓰였는지. */
const usesPlainAccentText = (el: Element) => /(^|\s)text-accent(\s|$)/.test(el.className);

describe("A11-B1/B2 색 대비 계산 (WCAG AA 4.5:1)", () => {
  it("text-tertiary는 흰색·surface 위에서 4.5 이상이다", () => {
    expect(contrast(token("text-tertiary"), WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("text-tertiary"), SURFACE)).toBeGreaterThanOrEqual(4.5);
  });

  it("border-strong(순위 숫자의 이전 색)은 흰색 위 1.39라 글자로 쓸 수 없다", () => {
    expect(contrast(token("border-strong"), WHITE)).toBeLessThan(1.5);
  });

  it("accent는 흰색 위에서만 통과하고 surface·accent-weak 위에서는 4.5 미달이다", () => {
    expect(contrast(token("accent"), WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("accent"), SURFACE)).toBeLessThan(4.5);
    expect(contrast(token("accent"), ACCENT_WEAK)).toBeLessThan(4.5);
  });

  it("accent-strong은 흰색·surface·accent-weak 위에서 모두 4.5 이상이다", () => {
    for (const bg of [WHITE, SURFACE, ACCENT_WEAK]) {
      expect(contrast(token("accent-strong"), bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("글상자 포커스 표시(accent)는 흰 바탕 대비 3:1 이상이다", () => {
    expect(contrast(token("accent"), WHITE)).toBeGreaterThanOrEqual(3);
  });
});

describe("A11-B1 인기글 순위 숫자", () => {
  it("4위 이하 숫자는 text-tertiary, 1~3위는 accent", () => {
    const posts = Array.from({ length: 5 }, (_, i) => makePost({ id: i + 1, title: `글 ${i + 1}` }));
    const { container } = render(<BoardSide popular={posts} unanswered={[]} now="2026-12-09T12:00" />);
    const ranks = [...container.querySelectorAll("ol li > span[aria-hidden]")];
    expect(ranks).toHaveLength(5);
    expect(ranks[0].className).toContain("text-accent");
    for (const rank of ranks.slice(3)) {
      expect(rank.className).toContain("text-text-tertiary");
      expect(rank.className).not.toContain("text-border-strong");
    }
  });
});

describe("A11-B2 작은 accent 글자가 surface 위에 놓이는 곳", () => {
  it("글쓰기 안내(bg-surface)의 이용 규칙 문구", () => {
    render(<WritingNotice />);
    const el = screen.getByText(/전체 이용 규칙 보기/);
    expect(el.className).toContain("text-accent-strong");
    expect(usesPlainAccentText(el)).toBe(false);
  });

  it("공지 행(bg-surface)의 분류·댓글 수", () => {
    const notice = makePost({ category: "notice", commentCount: 3 });
    render(
      <table>
        <tbody>
          <BoardTableRow post={notice} now="2026-12-09T12:00" />
        </tbody>
      </table>,
    );
    expect(usesPlainAccentText(screen.getByText("공지"))).toBe(false);
    expect(screen.getByText("공지").className).toContain("text-accent-strong");
    expect(usesPlainAccentText(screen.getByLabelText("댓글 3개"))).toBe(false);
  });

  it("모바일 공지 항목(bg-surface)의 분류·댓글 수", () => {
    const notice = makePost({ category: "notice", commentCount: 2 });
    render(<BoardMobileList notices={[notice]} posts={[]} now="2026-12-09T12:00" />);
    expect(usesPlainAccentText(screen.getByText("공지"))).toBe(false);
    expect(screen.getByText("공지").className).toContain("text-accent-strong");
    expect(usesPlainAccentText(screen.getByLabelText("댓글 2개"))).toBe(false);
  });

  it("모바일 목록의 운영진 배지", () => {
    const staff = makePost({ id: 41, author: "프롬핏운영자", isStaff: true });
    const member = makePost({ id: 42, author: "운영자", isStaff: false });
    render(<BoardMobileList notices={[]} posts={[staff, member]} now="2026-12-09T12:00" />);
    const badges = screen.getAllByText("운영진");
    expect(badges).toHaveLength(1);
    expect(usesPlainAccentText(badges[0])).toBe(false);
    expect(badges[0].className).toContain("text-accent-strong");
  });

  it("로그인 링크(bg-surface 안내문 안에도 쓰임)", () => {
    render(<LoginLink />);
    expect(screen.getByRole("link").className).toContain("text-accent-strong");
  });

  it("활성 추천 버튼(accent-weak 바탕) 글자", () => {
    expect(ACTION_ACTIVE).toContain("text-accent-strong");
    expect(ACTION_ACTIVE).not.toMatch(/(^|\s)text-accent(\s|$)/);
  });
});

describe("A11-B3 EditorToolbar", () => {
  it("화살표 이동이 없으므로 toolbar가 아니라 이름 있는 group이다", () => {
    render(<EditorToolbar onFormat={() => {}} imageCount={0} onInsertImage={() => {}} />);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "글 서식" })).toBeInTheDocument();
  });

  it("이미지 버튼은 실제 버튼이고 누르면 파일 선택창을 연다(서식 버튼은 부르지 않는다)", () => {
    const onFormat = vi.fn();
    render(<EditorToolbar onFormat={onFormat} imageCount={0} onInsertImage={() => {}} />);
    const image = screen.getByRole("button", { name: "이미지 첨부" });
    expect(image).not.toHaveAttribute("aria-disabled");
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp,image/gif");
    expect(input).toHaveAttribute("multiple");
    const click = vi.spyOn(input!, "click");
    fireEvent.click(image);
    expect(click).toHaveBeenCalledTimes(1);
    expect(onFormat).not.toHaveBeenCalled();
  });
});

describe("A11-B4 BodyField", () => {
  const renderBody = (error?: string) =>
    render(<BodyField value="" error={error} textareaRef={null} promptLabel="프롬프트" onChange={() => {}} onFormat={() => {}} onInsertImage={() => {}} />);

  it("오류 문구는 한 번만 그려지고 textarea와 연결된다", () => {
    renderBody("내용을 입력해 주세요.");
    expect(screen.getAllByText("내용을 입력해 주세요.")).toHaveLength(1);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(document.getElementById(textarea.getAttribute("aria-describedby")!)).toHaveTextContent("내용을 입력해 주세요.");
  });

  it("오류가 없으면 aria-invalid·describedby가 없다", () => {
    renderBody();
    const textarea = screen.getByRole("textbox");
    expect(textarea).not.toHaveAttribute("aria-invalid");
    expect(textarea).not.toHaveAttribute("aria-describedby");
  });

  it("textarea의 outline을 지운 대신 래퍼가 focus-within 테두리+링을 그린다", () => {
    const { container } = renderBody();
    const wrapper = screen.getByRole("textbox").closest('[class*="focus-within:"]')!;
    expect(screen.getByRole("textbox").className).toContain("focus:outline-none");
    expect(wrapper.className).toContain("focus-within:border-accent");
    expect(wrapper.className).toContain("focus-within:ring-");
    expect(container.contains(wrapper)).toBe(true);
  });
});

describe("A11-B5 ReportButton 목표 크기", () => {
  it("사유 라벨·신고하기·취소가 min-h-11(44px)", () => {
    render(<ReportButton targetType="post" targetId={7} loggedIn />);
    fireEvent.click(screen.getByRole("button", { name: "글 신고" }));
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio.closest("label")!.className).toContain("min-h-11");
    }
    expect(screen.getByRole("button", { name: "신고하기" }).className).toContain("min-h-11");
    expect(screen.getByRole("button", { name: "취소" }).className).toContain("min-h-11");
  });
});
