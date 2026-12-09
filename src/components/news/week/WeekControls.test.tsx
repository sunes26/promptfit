import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { WeekControls } from "./WeekControls";

afterEach(cleanup);

describe("WeekControls 개수 표시", () => {
  it("role 없는 span에 aria-label을 쓰지 않고 숨은 글자로 '개'를 붙인다", () => {
    const { container } = render(
      <WeekControls count={3} summaryOnly={false} onSummaryOnlyChange={vi.fn()} view="card" onViewChange={vi.fn()} />,
    );
    expect(container.querySelector("span[aria-label]")).toBeNull();
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toHaveTextContent("수록된 소식3개");
    const unit = heading.querySelector(".sr-only");
    expect(unit).toHaveTextContent("개");
  });
});
