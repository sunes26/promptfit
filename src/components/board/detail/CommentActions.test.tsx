import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toggleCommentLikeAction } from "@/app/board/actions";
import type { ToggleLikeResult } from "@/lib/board/action-types";
import { CommentActions } from "./CommentActions";

vi.mock("@/app/board/actions", () => ({ toggleCommentLikeAction: vi.fn(), reportAction: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/board/7", useRouter: () => ({ refresh: vi.fn() }) }));

const likeAction = vi.mocked(toggleCommentLikeAction);

beforeEach(() => {
  likeAction.mockReset();
});
afterEach(cleanup);

describe("CommentActions (댓글 추천)", () => {
  it("추천 N 버튼과 댓글 신고 버튼이 있다", () => {
    render(<CommentActions commentId={3} postId={7} likes={12} loggedIn liked={false} />);
    expect(screen.getByRole("button", { name: "추천 12" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "댓글 신고" })).toBeInTheDocument();
  });

  it("viewer가 이미 추천한 댓글이면 켜진 채로 시작한다", () => {
    render(<CommentActions commentId={3} postId={7} likes={12} loggedIn liked />);
    expect(screen.getByRole("button", { name: "추천 12" })).toHaveAttribute("aria-pressed", "true");
  });

  it("비로그인이면 로그인 안내만 보이고 서버를 부르지 않는다", () => {
    render(<CommentActions commentId={3} postId={7} likes={0} loggedIn={false} liked={false} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 0" }));
    expect(screen.getByRole("status")).toHaveTextContent("로그인하면 추천할 수 있어요");
    expect(screen.getByRole("link", { name: "로그인하기" })).toHaveAttribute("href", "/login?next=%2Fboard%2F7");
    expect(likeAction).not.toHaveBeenCalled();
  });

  it("낙관적으로 올리고 서버 결과로 확정한다", async () => {
    let resolve!: (value: ToggleLikeResult) => void;
    likeAction.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<CommentActions commentId={3} postId={7} likes={4} loggedIn liked={false} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 4" }));
    expect(screen.getByRole("button", { name: "추천 5" })).toHaveAttribute("aria-pressed", "true");
    expect(likeAction).toHaveBeenCalledWith(3);
    await act(async () => resolve({ ok: true, liked: true }));
    expect(screen.getByRole("button", { name: "추천 5" })).toHaveAttribute("aria-pressed", "true");
  });

  it("실패하면 되돌리고 메시지를 보인다", async () => {
    likeAction.mockResolvedValue({ ok: false, error: "failed", message: "이메일 인증을 마치면 이용할 수 있어요." });
    render(<CommentActions commentId={3} postId={7} likes={4} loggedIn liked={false} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 4" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("이메일 인증"));
    expect(screen.getByRole("button", { name: "추천 4" })).toHaveAttribute("aria-pressed", "false");
  });

  it("추천을 취소하면 숫자가 줄어든다", async () => {
    likeAction.mockResolvedValue({ ok: true, liked: false });
    render(<CommentActions commentId={3} postId={7} likes={4} loggedIn liked />);
    fireEvent.click(screen.getByRole("button", { name: "추천 4" }));
    expect(screen.getByRole("button", { name: "추천 3" })).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(likeAction).toHaveBeenCalled());
  });
});
