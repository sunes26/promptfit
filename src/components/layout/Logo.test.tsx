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
});
