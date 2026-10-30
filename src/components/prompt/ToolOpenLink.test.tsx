import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ToolOpenLink } from "./ToolOpenLink";

describe("ToolOpenLink", () => {
  it("opens ChatGPT with the text filled in the input", () => {
    render(<ToolOpenLink tool="chatgpt" text={"첫 줄\n둘째 줄"} size="tag" />);
    const link = screen.getByRole("link", { name: "ChatGPT에서 열기 (새 창)" });
    expect(link).toHaveAttribute("href", "https://chatgpt.com/?prompt=%EC%B2%AB%20%EC%A4%84%0A%EB%91%98%EC%A7%B8%20%EC%A4%84");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("marks Gemini as copy-then-open", () => {
    render(<ToolOpenLink tool="gemini" text="가" />);
    expect(screen.getByRole("link", { name: "Gemini에서 열기 (복사한 뒤 새 창)" })).toHaveAttribute(
      "href",
      "https://gemini.google.com/app",
    );
  });

  it("shows a plain tag for tools it cannot open", () => {
    render(<ToolOpenLink tool="etc" text="가" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("기타")).toBeInTheDocument();
  });
});
