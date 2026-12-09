import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCommentAction, deleteCommentAction, deletePostAction } from "@/app/board/actions";
import { CommentActions } from "./CommentActions";
import { PostOwnerActions } from "./PostOwnerActions";
import { isMine } from "./is-mine";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("@/app/board/actions", () => ({
  toggleCommentLikeAction: vi.fn(),
  reportAction: vi.fn(),
  createCommentAction: vi.fn(),
  deleteCommentAction: vi.fn(),
  deletePostAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/board/7", useRouter: () => ({ refresh }) }));

const deleteComment = vi.mocked(deleteCommentAction);
const deletePost = vi.mocked(deletePostAction);
const createComment = vi.mocked(createCommentAction);

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("isMine", () => {
  it("로그인했고 작성자가 같을 때만 true", () => {
    expect(isMine({ userId: "a" }, "a")).toBe(true);
    expect(isMine({ userId: "a" }, "b")).toBe(false);
    expect(isMine({ userId: undefined }, "a")).toBe(false);
    expect(isMine({ userId: "a" }, undefined)).toBe(false);
  });
});

describe("PostOwnerActions", () => {
  it("수정 링크는 수정 화면으로 간다", () => {
    render(<PostOwnerActions postId={7} />);
    expect(screen.getByRole("link", { name: "수정" })).toHaveAttribute("href", "/board/7/edit");
  });

  it("삭제는 확인 창을 거쳐야 서버를 부른다", async () => {
    deletePost.mockResolvedValue({ ok: false, error: "failed", message: "이미 삭제된 글이에요." });
    render(<PostOwnerActions postId={7} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    expect(deletePost).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toHaveAccessibleName("이 글을 삭제할까요?");
    fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    await waitFor(() => expect(deletePost).toHaveBeenCalledWith(7));
    expect(await screen.findByRole("alert")).toHaveTextContent("이미 삭제된 글이에요.");
  });

  it("삭제 성공 때 서버가 던지는 redirect 신호는 오류로 보이지 않는다", async () => {
    deletePost.mockRejectedValue(Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;replace;/board;307;" }));
    render(<PostOwnerActions postId={7} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    await waitFor(() => expect(deletePost).toHaveBeenCalled());
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("취소하면 서버를 부르지 않고 닫힌다", () => {
    render(<PostOwnerActions postId={7} />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    expect(deletePost).not.toHaveBeenCalled();
  });
});

describe("CommentActions (답글·삭제)", () => {
  it("최상위 댓글만 답글 버튼이 있다", () => {
    const { rerender } = render(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} canReply />);
    expect(screen.getByRole("button", { name: "답글" })).toBeInTheDocument();
    rerender(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} canReply={false} />);
    expect(screen.queryByRole("button", { name: "답글" })).toBeNull();
  });

  it("삭제 버튼은 내 댓글에만 있다", () => {
    const { rerender } = render(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} isMine />);
    expect(screen.getByRole("button", { name: "삭제" })).toBeInTheDocument();
    rerender(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} />);
    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
  });

  it("비로그인이 답글을 누르면 로그인 안내만 보이고 입력 창은 열리지 않는다", () => {
    render(<CommentActions commentId={3} postId={7} likes={0} loggedIn={false} liked={false} canReply />);
    fireEvent.click(screen.getByRole("button", { name: "답글" }));
    expect(screen.getByRole("status")).toHaveTextContent("로그인하면 답글을 남길 수 있어요");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("답글을 쓰면 부모 댓글 id와 함께 보내고 입력 창을 닫는다", async () => {
    createComment.mockResolvedValue({ ok: true });
    render(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} canReply />);
    fireEvent.click(screen.getByRole("button", { name: "답글" }));
    fireEvent.change(screen.getByRole("textbox", { name: "답글 쓰기" }), { target: { value: "답글입니다" } });
    fireEvent.click(screen.getByRole("button", { name: "답글 등록" }));
    await waitFor(() => expect(createComment).toHaveBeenCalledWith({ postId: 7, parentId: 3, body: "답글입니다" }));
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    expect(refresh).toHaveBeenCalled();
  });

  it("댓글 삭제 성공 시 확인 창을 닫고 목록을 새로 불러온다", async () => {
    deleteComment.mockResolvedValue({ ok: true });
    render(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} isMine />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    expect(screen.getByRole("dialog")).toHaveAccessibleName("이 댓글을 삭제할까요?");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "삭제하기" })));
    await waitFor(() => expect(deleteComment).toHaveBeenCalledWith(3));
    expect(refresh).toHaveBeenCalled();
  });

  it("댓글 삭제 실패 시 이유를 확인 창 안에 보인다", async () => {
    deleteComment.mockResolvedValue({ ok: false, error: "failed", message: "내 댓글만 삭제할 수 있어요." });
    render(<CommentActions commentId={3} postId={7} likes={0} loggedIn liked={false} isMine />);
    fireEvent.click(screen.getByRole("button", { name: "삭제" }));
    fireEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("내 댓글만 삭제할 수 있어요.");
    expect(refresh).not.toHaveBeenCalled();
  });
});
