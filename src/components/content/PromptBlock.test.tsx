import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromptBlock } from "./PromptBlock";
import { buildOpenTarget } from "./prompt-links";

vi.mock("@/components/vault/LessonSaveButton", () => ({
  LessonSaveButton: () => <button type="button">저장</button>,
}));

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

function mockClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

afterEach(() => {
  cleanup();
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
  vi.restoreAllMocks();
});

describe("PromptBlock", () => {
  it("복사에 성공하면 '복사됨'을 보여 주고 본문 글자를 복사한다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    render(
      <PromptBlock tool="chatgpt">
        <p>
          너는 <mark>[역할]</mark>이야.
        </p>
      </PromptBlock>,
    );
    fireEvent.click(screen.getByRole("button", { name: "복사" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "복사됨" })).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledWith("너는 [역할]이야.");
    expect(screen.getByRole("status")).toHaveTextContent("복사했어요");
  });

  it("복사에 실패하면 '복사 실패'를 보여 준다", async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    Object.defineProperty(document, "execCommand", { value: vi.fn().mockReturnValue(false), configurable: true });
    render(<PromptBlock text="안녕" />);
    fireEvent.click(screen.getByRole("button", { name: "복사" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "복사 실패" })).toBeInTheDocument());
  });

  it("ChatGPT 열기 링크는 인코딩된 질문을 담는다", () => {
    render(<PromptBlock tool="chatgpt" text="a b" />);
    const link = screen.getByRole("link", { name: /ChatGPT 열기/ });
    expect(link).toHaveAttribute("href", "https://chatgpt.com/?prompt=a%20b");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("URL이 2000자를 넘으면 복사한 뒤 연다", () => {
    const long = "가".repeat(400);
    expect(buildOpenTarget("claude", long)).toMatchObject({ copyFirst: true, label: "복사 후 열기" });
    render(<PromptBlock tool="claude" text={long} />);
    expect(screen.getByRole("link", { name: /복사한 뒤 새 창/ })).toBeInTheDocument();
  });

  it("Gemini는 미리 채우지 않고 복사한 뒤 연다", () => {
    render(<PromptBlock tool="gemini" text="질문" />);
    expect(screen.getByRole("link", { name: /복사한 뒤 새 창/ })).toHaveAttribute(
      "href",
      "https://gemini.google.com/app",
    );
  });
});
