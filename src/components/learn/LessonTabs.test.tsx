import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(cleanup);
import { LessonTabs } from "./LessonTabs";

const TABS = [
  { id: "concept", label: "개념", done: true },
  { id: "example", label: "예시" },
  { id: "practice", label: "따라 하기" },
  { id: "quiz", label: "확인 퀴즈", detail: "3문항" },
] as const;

function Harness() {
  const [active, setActive] = useState("concept");
  return (
    <LessonTabs
      tabs={TABS}
      activeId={active}
      onChange={setActive}
      panels={{ concept: "개념 내용", example: "예시 내용", practice: "실습 내용", quiz: "퀴즈 내용" }}
    />
  );
}

describe("LessonTabs", () => {
  it("marks only the active tab as selected", () => {
    render(<Harness />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false", "false", "false"]);
  });

  it("keeps inactive panels in the DOM but hidden", () => {
    render(<Harness />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("개념 내용");
    const all = screen.getAllByRole("tabpanel", { hidden: true });
    expect(all).toHaveLength(4);
    expect(all.filter((p) => p.hasAttribute("hidden"))).toHaveLength(3);
    expect(screen.getByText("퀴즈 내용")).toBeInTheDocument();
  });

  it("moves with arrow keys, wrapping, and Home/End", () => {
    render(<Harness />);
    const tabs = screen.getAllByRole("tab");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveFocus();
    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[3], { key: "ArrowRight" });
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(tabs[3], { key: "Home" });
    expect(tabs[0]).toHaveFocus();
  });

  it("uses roving tabindex and switches on click", () => {
    render(<Harness />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    fireEvent.click(tabs[2]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("실습 내용");
  });

  it("글자가 크면(칸 폭 16rem 이하) 탭이 2x2 격자로 접히고 모두 보인다", () => {
    render(<Harness />);
    const list = screen.getByRole("tablist");
    expect(list.className).toContain("grid-cols-4");
    expect(list.className).toContain("@max-[16rem]:grid-cols-2");
    expect(list.parentElement?.className).toContain("@container");
  });
});
