import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PostBody } from "./PostBody";
import { makePost } from "./fixtures";

vi.mock("@/components/vault/BoardSaveButton", () => ({
  BoardSaveButton: ({ postId, postTitle }: { postId: number; postTitle: string }) => (
    <button type="button" data-post-id={postId} data-post-title={postTitle}>
      저장
    </button>
  ),
}));

afterEach(cleanup);

describe("PostBody 서식", () => {
  const bodyRaw = "**중요** [문서](https://example.com)\n- 하나\n- 둘\n```\n너는 편집자야.\n  - 짧게\n```";

  it("굵게·링크·목록·프롬프트 블록을 기호 없이 그린다", () => {
    const { container } = render(<PostBody post={makePost({ bodyRaw })} />);
    expect(container.querySelector("strong")).toHaveTextContent("중요");
    const link = screen.getByRole("link", { name: "문서" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link.getAttribute("rel")).toContain("nofollow");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(container.querySelector("blockquote")?.textContent).toBe("너는 편집자야.\n  - 짧게");
    expect(container.textContent).not.toMatch(/\*\*|```|\]\(/);
  });

  it("원문이 없으면(시드) 문단 배열을 그대로 그린다", () => {
    render(<PostBody post={makePost()} />);
    expect(screen.getByText("첫 문단입니다.")).toBeInTheDocument();
    expect(screen.getByText("둘째 문단입니다.")).toBeInTheDocument();
  });

  it("HTML은 글자로만 보인다", () => {
    const { container } = render(<PostBody post={makePost({ bodyRaw: "<img src=x onerror=alert(1)>" })} />);
    expect(container.querySelector("img")).toBeNull();
  });
});
