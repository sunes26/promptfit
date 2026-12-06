import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PromptCopyButton } from "./PromptCopyButton";

afterEach(cleanup);

describe("PromptCopyButton", () => {
  it("size·hideOnMobile은 기본 클래스와 겹치지 않게 붙는다", () => {
    render(<PromptCopyButton text="글" promptId="p1" tool="chatgpt" variant="primary" size="lg" hideOnMobile />);
    const button = screen.getByRole("button", { name: "복사" });
    expect(button.className).toContain("max-md:hidden");
    expect(button.className).toContain("min-h-12");
    expect(button.className).not.toContain("min-h-11");
    expect(button.className).toContain("rounded-button");
    expect(button.className).not.toContain("rounded-control");
  });
});
