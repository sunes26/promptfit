import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PostBody } from "./PostBody";
import { PromptBlock } from "./PromptBlock";
import { makePost } from "./fixtures";

vi.mock("@/components/vault/BoardSaveButton", () => ({
  BoardSaveButton: ({ postId, postTitle }: { postId: number; postTitle: string }) => (
    <button type="button" data-post-id={postId} data-post-title={postTitle}>
      저장
    </button>
  ),
}));

vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("게시판 프롬프트 블록 복사 버튼", () => {
  it("블록마다 복사 버튼이 있고, 누르면 원문을 줄바꿈 그대로 복사한다", async () => {
    const text = "너는 편집자야.\n  - 짧게\n\n<b>그대로</b>";
    render(<PromptBlock label="프롬프트" text={text} />);
    const button = screen.getByRole("button", { name: "프롬프트 복사" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(writeText).toHaveBeenCalledWith(text);
    expect(button).toHaveTextContent("복사됨");
    expect(screen.getByRole("status")).toHaveTextContent("클립보드에 복사했어요");
  });

  it("복사됨 표시는 잠시 뒤 원래대로 돌아온다", async () => {
    vi.useFakeTimers();
    render(<PromptBlock label="제가 보낸 프롬프트" text="안녕" />);
    const button = screen.getByRole("button", { name: "제가 보낸 프롬프트 복사" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(button).toHaveTextContent("복사됨");
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(button).toHaveTextContent("복사");
    expect(button).not.toHaveTextContent("복사됨");
  });

  it("클립보드 API가 실패하면 실패를 알린다(대체 복사도 안 될 때)", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    const exec = vi.fn(() => false);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    render(<PromptBlock label="프롬프트" text="안녕" />);
    const button = screen.getByRole("button", { name: "프롬프트 복사" });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(exec).toHaveBeenCalledWith("copy");
    expect(button).toHaveTextContent("복사 실패");
  });

  it("본문 코드 블록과 별도 프롬프트 블록 모두에 버튼이 붙는다", () => {
    render(<PostBody post={makePost({ bodyRaw: "설명\n```\n첫 프롬프트\n```", promptBlock: "둘째 프롬프트" })} />);
    expect(screen.getAllByRole("button", { name: /복사$/ })).toHaveLength(2);
  });

  it("버튼 글자는 인용 원문에 섞이지 않는다", () => {
    const { container } = render(<PromptBlock label="프롬프트" text="원문" />);
    expect(container.querySelector("blockquote")?.textContent).toBe("원문");
  });

  it("글 상세에서는 복사 버튼 왼쪽에 저장 버튼이 붙고 글 번호·제목을 받는다", () => {
    render(<PostBody post={makePost({ id: 42, title: "회의록 정리", bodyRaw: "설명", promptBlock: "프롬프트 본문" })} />);
    const save = screen.getByRole("button", { name: "저장" });
    expect(save).toHaveAttribute("data-post-id", "42");
    expect(save).toHaveAttribute("data-post-title", "회의록 정리");
    const copy = screen.getByRole("button", { name: /복사$/ });
    expect(save.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("source가 없으면 저장 버튼이 없다(작성 미리보기)", () => {
    render(<PromptBlock label="프롬프트" text="원문" />);
    expect(screen.queryByRole("button", { name: "저장" })).toBeNull();
  });
});
