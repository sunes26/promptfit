import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MobileTocBar, tocScrollOffset } from "./MobileTocBar";

afterEach(cleanup);

describe("tocScrollOffset", () => {
  it("clears the header, the gap and the sticky bar", () => {
    expect(tocScrollOffset(false)).toBe(64 + 8 + 48 + 16);
    expect(tocScrollOffset(true)).toBe(76 + 8 + 48 + 16);
  });
});

describe("MobileTocBar", () => {
  it("renders nothing without headings", () => {
    const { container } = render(<MobileTocBar headings={[]} articleId="a" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows the first heading in the bar button", () => {
    render(
      <MobileTocBar
        articleId="a"
        className="mt-5"
        headings={[
          { id: "one", text: "1. 가입하기", level: 2 },
          { id: "two", text: "2. 첫 질문 보내기", level: 2 },
        ]}
      />,
    );
    const button = screen.getByRole("button", { name: /^목차/ });
    expect(button.textContent).toContain("1. 가입하기");
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});
