import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCommentAction } from "@/app/board/actions";
import { CommentForm } from "./CommentForm";

const refresh = vi.fn();

vi.mock("@/app/board/actions", () => ({ createCommentAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  usePathname: () => "/board/7",
}));

const createComment = vi.mocked(createCommentAction);

beforeEach(() => {
  createComment.mockReset();
  refresh.mockReset();
});
afterEach(cleanup);

function write(text: string) {
  fireEvent.change(screen.getByLabelText("댓글 쓰기"), { target: { value: text } });
}

describe("CommentForm", () => {
  it("로그인했으면 이름 붙은 입력창과 등록 버튼이 있다", () => {
    render(<CommentForm postId={7} loggedIn />);
    expect(screen.getByLabelText("댓글 쓰기")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "댓글 등록" })).toBeEnabled();
  });

  it("비로그인이면 입력창 대신 로그인 안내와 링크를 보인다", () => {
    render(<CommentForm postId={7} loggedIn={false} />);
    expect(screen.queryByLabelText("댓글 쓰기")).not.toBeInTheDocument();
    expect(screen.getByText(/로그인하면 남길 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인하기" })).toHaveAttribute("href", "/login?next=%2Fboard%2F7");
  });

  it("성공하면 입력을 비우고 목록을 새로 불러온다", async () => {
    createComment.mockResolvedValue({ ok: true });
    render(<CommentForm postId={7} loggedIn />);
    write("좋은 글이에요");
    fireEvent.click(screen.getByRole("button", { name: "댓글 등록" }));

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(createComment).toHaveBeenCalledWith({ postId: 7, body: "좋은 글이에요" });
    expect((screen.getByLabelText("댓글 쓰기") as HTMLTextAreaElement).value).toBe("");
    expect(screen.getByRole("status")).toHaveTextContent("댓글을 남겼어요");
  });

  it("실패하면 서버 메시지를 보이고 쓴 글을 그대로 둔다", async () => {
    createComment.mockResolvedValue({
      ok: false,
      error: "failed",
      message: "댓글을 너무 빠르게 남기고 있어요. 1분 뒤에 다시 시도해 주세요.",
    });
    render(<CommentForm postId={7} loggedIn />);
    write("안녕하세요");
    fireEvent.click(screen.getByRole("button", { name: "댓글 등록" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1분 뒤에"));
    expect((screen.getByLabelText("댓글 쓰기") as HTMLTextAreaElement).value).toBe("안녕하세요");
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "댓글 등록" })).toBeEnabled();
  });

  it("빈 댓글은 서버를 부르지 않고 안내한다", () => {
    render(<CommentForm postId={7} loggedIn />);
    write("   ");
    fireEvent.click(screen.getByRole("button", { name: "댓글 등록" }));
    expect(screen.getByRole("status")).toHaveTextContent("댓글 내용을 적어 주세요");
    expect(createComment).not.toHaveBeenCalled();
  });

  it("세션이 끊겼다는 응답이면 로그인 링크를 준다", async () => {
    createComment.mockResolvedValue({ ok: false, error: "login", message: "로그인이 필요해요." });
    render(<CommentForm postId={7} loggedIn />);
    write("내용");
    fireEvent.click(screen.getByRole("button", { name: "댓글 등록" }));
    expect(await screen.findByRole("link", { name: "로그인하기" })).toBeInTheDocument();
  });

  it("액션이 던져도 일반 안내를 보이고 쓴 글을 지키며 등록 중 상태에서 벗어난다", async () => {
    createComment.mockRejectedValue(new Error("network"));
    render(<CommentForm postId={7} loggedIn />);
    write("내용");
    fireEvent.click(screen.getByRole("button", { name: "댓글 등록" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("처리하지 못했어요"));
    expect((screen.getByLabelText("댓글 쓰기") as HTMLTextAreaElement).value).toBe("내용");
  });
});
