import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProgressBar } from "./ProgressBar";

afterEach(cleanup);

describe("ProgressBar", () => {
  it("clamps the value and exposes progressbar semantics", () => {
    render(<ProgressBar value={12} max={10} label="진행률" />);
    const bar = screen.getByRole("progressbar", { name: "진행률" });
    expect(bar).toHaveAttribute("aria-valuenow", "10");
    expect(bar).toHaveAttribute("aria-valuemax", "10");
    expect((bar.firstElementChild as HTMLElement).style.width).toBe("100%");
  });

  it("uses the gray track and blue fill by default", () => {
    render(<ProgressBar value={3} max={10} label="기본" />);
    const bar = screen.getByRole("progressbar", { name: "기본" });
    expect(bar.className).toContain("bg-bg-surface-2");
    expect(bar.firstElementChild?.className).toContain("bg-accent");
  });

  it("inverse tone draws a white fill on a translucent white track", () => {
    render(<ProgressBar value={3} max={10} label="배너" tone="inverse" />);
    const bar = screen.getByRole("progressbar", { name: "배너" });
    expect(bar.className).toContain("bg-text-inverse/25");
    expect(bar.className).not.toContain("bg-bg-surface-2");
    expect(bar.firstElementChild?.className).toContain("bg-text-inverse");
    expect((bar.firstElementChild as HTMLElement).style.width).toBe("30%");
  });
});
