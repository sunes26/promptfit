import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TemplateRail, type RailItem } from "./TemplateRail";

const templates: readonly RailItem[] = [
  { key: "t1", href: "/prompts/a", title: "업무 사과 메일", meta: "메일 · 템플릿", text: "사과 메일", foot: "복사 가능", avatarSlug: "apology-email" },
];
const lessons: readonly RailItem[] = [
  { key: "l1", href: "/courses/beginner/what-is-ai", title: "AI는 무엇인가", meta: "초급 · 1강", text: "목표", foot: "약 6분 · 퀴즈 2문항", order: 1 },
];

describe("TemplateRail", () => {
  it("처음에는 템플릿을 보여 주고 코스 탭으로 바꿀 수 있다", () => {
    render(<TemplateRail templates={templates} lessons={lessons} />);
    const list = () => screen.getByRole("list", { name: /목록/ });
    expect(screen.getByRole("button", { name: "템플릿" })).toHaveAttribute("aria-pressed", "true");
    expect(within(list()).getByRole("link", { name: /업무 사과 메일/ })).toHaveAttribute("href", "/prompts/a");

    fireEvent.click(screen.getByRole("button", { name: "코스" }));
    expect(screen.getByRole("button", { name: "코스" })).toHaveAttribute("aria-pressed", "true");
    expect(within(list()).getByRole("link", { name: /AI는 무엇인가/ })).toHaveAttribute(
      "href",
      "/courses/beginner/what-is-ai",
    );
    expect(within(list()).queryByText("업무 사과 메일")).toBeNull();
  });

  it("이전·다음 버튼은 목록을 가로로 넘긴다", () => {
    render(<TemplateRail templates={templates} lessons={lessons} />);
    const list = screen.getByRole("list", { name: /목록/ });
    const scrollBy = vi.fn();
    Object.defineProperty(list, "scrollBy", { value: scrollBy });
    Object.defineProperty(list, "clientWidth", { value: 600 });

    fireEvent.click(screen.getByRole("button", { name: "다음 템플릿" }));
    fireEvent.click(screen.getByRole("button", { name: "이전 템플릿" }));
    expect(scrollBy).toHaveBeenNthCalledWith(1, expect.objectContaining({ left: 600 }));
    expect(scrollBy).toHaveBeenNthCalledWith(2, expect.objectContaining({ left: -600 }));
  });
});
