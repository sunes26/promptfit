import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PromptLibrary, type LibraryPrompt } from "./PromptLibrary";

const prompts: readonly LibraryPrompt[] = [
  { slug: "apology-email", title: "업무 사과 메일", description: "사과 메일을 써요", category: "메일" },
  { slug: "excel-formula", title: "엑셀 수식 만들기", description: "수식을 만들어요", category: "엑셀·데이터" },
  { slug: "meeting-minutes", title: "회의록 정리", description: "회의록을 정리해요", category: "업무" },
  { slug: "report-one-page", title: "보고서 1쪽 요약", description: "보고서를 요약해요", category: "업무" },
];

function titles(): string[] {
  return within(screen.getByRole("list", { name: "프롬프트 목록" }))
    .getAllByRole("heading", { level: 3 })
    .map((h) => h.textContent ?? "");
}

describe("PromptLibrary", () => {
  it("처음에는 전체에서 앞의 3개를 보여 준다", () => {
    render(<PromptLibrary prompts={prompts} />);
    expect(screen.getByRole("button", { name: "전체" })).toHaveAttribute("aria-pressed", "true");
    expect(titles()).toEqual(["업무 사과 메일", "엑셀 수식 만들기", "회의록 정리"]);
  });

  it("분류 칩을 누르면 그 분류의 템플릿만 보여 준다", () => {
    render(<PromptLibrary prompts={prompts} />);
    fireEvent.click(screen.getByRole("button", { name: "업무" }));
    expect(screen.getByRole("button", { name: "업무" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "전체" })).toHaveAttribute("aria-pressed", "false");
    expect(titles()).toEqual(["회의록 정리", "보고서 1쪽 요약"]);
  });

  it("카드는 템플릿 상세로 가고 템플릿·빈칸 배지는 없다", () => {
    render(<PromptLibrary prompts={prompts} />);
    const link = screen.getByRole("link", { name: /업무 사과 메일/ });
    expect(link).toHaveAttribute("href", "/prompts/apology-email");
    expect(within(link).queryByText(/빈칸/)).not.toBeInTheDocument();
    expect(within(link).queryByText("템플릿")).not.toBeInTheDocument();
  });

  it("전체 보기 링크가 있다", () => {
    render(<PromptLibrary prompts={prompts} />);
    expect(screen.getByRole("link", { name: "템플릿 전체 보기" })).toHaveAttribute("href", "/prompts");
  });
});
