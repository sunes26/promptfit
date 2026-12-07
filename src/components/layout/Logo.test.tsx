import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Logo } from "./Logo";

afterEach(cleanup);

describe("Logo", () => {
  it("기본은 최소 높이 44, compact면 최소 높이를 붙이지 않는다", () => {
    const { rerender } = render(<Logo />);
    expect(screen.getByRole("link").className).toContain("min-h-11");
    rerender(<Logo compact showMark={false} />);
    expect(screen.getByRole("link").className).not.toContain("min-h-");
  });

  it("마크는 숨겨진 svg로 그리고, showMark=false(푸터)면 마크가 없다", () => {
    const { container, rerender } = render(<Logo />);
    expect(container.querySelector('span[aria-hidden="true"] svg')).not.toBeNull();
    rerender(<Logo showMark={false} />);
    expect(container.querySelector("svg")).toBeNull();
  });
});
