import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(cleanup);
import { QuizOption, QuizOptionGroup } from "./QuizOption";

describe("QuizOption", () => {
  it("is an unchecked radio by default", () => {
    render(<QuizOption label="보기 A" />);
    expect(screen.getByRole("radio", { name: "보기 A" })).toHaveAttribute("aria-checked", "false");
  });

  it("is checked when selected", () => {
    render(<QuizOption label="보기 A" state="selected" />);
    expect(screen.getByRole("radio")).toHaveAttribute("aria-checked", "true");
  });

  it("shows the 정답 text for correct", () => {
    render(<QuizOption label="보기 A" state="correct" />);
    expect(screen.getByText("정답")).toBeInTheDocument();
    expect(screen.getByRole("radio")).toHaveAttribute("aria-checked", "true");
  });

  it("shows the 오답 text for wrong", () => {
    render(<QuizOption label="보기 A" state="wrong" />);
    expect(screen.getByText("오답")).toBeInTheDocument();
    expect(screen.queryByText("정답")).not.toBeInTheDocument();
  });

  it("calls onSelect on click", () => {
    const onSelect = vi.fn();
    render(<QuizOption label="보기 A" onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("radio"));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("QuizOptionGroup", () => {
  function Harness() {
    const [picked, setPicked] = useState<string | null>(null);
    return (
      <QuizOptionGroup label="문제 1">
        {["a", "b", "c"].map((id) => (
          <QuizOption
            key={id}
            label={id}
            state={picked === id ? "selected" : "default"}
            onSelect={() => setPicked(id)}
          />
        ))}
      </QuizOptionGroup>
    );
  }

  it("exposes a radiogroup and moves selection with arrow keys", () => {
    render(<Harness />);
    expect(screen.getByRole("radiogroup", { name: "문제 1" })).toBeInTheDocument();
    const radios = screen.getAllByRole("radio");
    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: "ArrowDown" });
    expect(radios[1]).toHaveAttribute("aria-checked", "true");
    expect(radios[1]).toHaveFocus();
  });
});
