import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { togglePostLikeAction, togglePostScrapAction } from "@/app/board/actions";
import type { ToggleLikeResult, ToggleScrapResult } from "@/lib/board/action-types";
import { PostActions } from "./PostActions";

vi.mock("@/app/board/actions", () => ({
  togglePostLikeAction: vi.fn(),
  togglePostScrapAction: vi.fn(),
  reportAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/board/7" }));

const likeAction = vi.mocked(togglePostLikeAction);
const scrapAction = vi.mocked(togglePostScrapAction);

const ANON = { loggedIn: false, postLiked: false, postScrapped: false };
const MEMBER = { loggedIn: true, postLiked: false, postScrapped: false };

function setNavigator(key: "share" | "clipboard", value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe("PostActions", () => {
  beforeEach(() => {
    likeAction.mockReset();
    scrapAction.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    setNavigator("share", undefined);
    setNavigator("clipboard", undefined);
  });

  it("비로그인이면 추천 시 로그인 안내와 링크만 보이고 서버를 부르지 않는다", () => {
    render(<PostActions postId={7} likes={8} title="제목" viewer={ANON} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 8" }));
    expect(screen.getByRole("status")).toHaveTextContent("로그인하면 추천할 수 있어요");
    expect(screen.getByRole("link", { name: "로그인하기" })).toHaveAttribute("href", "/login?next=%2Fboard%2F7");
    expect(screen.getByRole("button", { name: "추천 8" })).toHaveAttribute("aria-pressed", "false");
    expect(likeAction).not.toHaveBeenCalled();
  });

  it("비로그인이 스크랩을 눌러도 로그인 안내", () => {
    render(<PostActions postId={7} likes={0} title="제목" viewer={ANON} />);
    fireEvent.click(screen.getByRole("button", { name: "스크랩" }));
    expect(screen.getByRole("status")).toHaveTextContent("로그인하면 스크랩할 수 있어요");
    expect(scrapAction).not.toHaveBeenCalled();
  });

  it("로그인했으면 추천을 낙관적으로 올리고, 서버 결과로 확정한다", async () => {
    const pending = deferred<ToggleLikeResult>();
    likeAction.mockReturnValue(pending.promise);
    render(<PostActions postId={7} likes={8} title="제목" viewer={MEMBER} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 8" }));

    // 서버 응답 전에 이미 바뀐다
    expect(screen.getByRole("button", { name: "추천 9" })).toHaveAttribute("aria-pressed", "true");
    expect(likeAction).toHaveBeenCalledWith(7);
    await act(async () => pending.resolve({ ok: true, liked: true }));
    expect(screen.getByRole("button", { name: "추천 9" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("서버가 실패하면 추천을 되돌리고 이유를 보인다", async () => {
    likeAction.mockResolvedValue({ ok: false, error: "failed", message: "이메일 인증을 마치면 이용할 수 있어요." });
    render(<PostActions postId={7} likes={8} title="제목" viewer={MEMBER} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 8" }));
    expect(screen.getByRole("button", { name: "추천 9" })).toBeInTheDocument();

    await waitFor(() => expect(screen.getByRole("button", { name: "추천 8" })).toHaveAttribute("aria-pressed", "false"));
    expect(screen.getByRole("status")).toHaveTextContent("이메일 인증을 마치면");
  });

  it("세션이 끊겨 login 오류가 오면 되돌리고 로그인 링크를 준다", async () => {
    likeAction.mockResolvedValue({ ok: false, error: "login", message: "로그인이 필요해요." });
    render(<PostActions postId={7} likes={1} title="제목" viewer={MEMBER} />);
    fireEvent.click(screen.getByRole("button", { name: "추천 1" }));
    expect(await screen.findByRole("link", { name: "로그인하기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "추천 1" })).toHaveAttribute("aria-pressed", "false");
  });

  it("액션이 던져도 되돌리고 일반 안내를 보인다", async () => {
    scrapAction.mockRejectedValue(new Error("network"));
    render(<PostActions postId={7} likes={0} title="제목" viewer={MEMBER} />);
    fireEvent.click(screen.getByRole("button", { name: "스크랩" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("처리하지 못했어요"));
    expect(screen.getByRole("button", { name: "스크랩" })).toHaveAttribute("aria-pressed", "false");
  });

  it("이미 추천·스크랩한 글은 켜진 채로 시작하고, 다시 누르면 추천 수가 줄어든다", async () => {
    likeAction.mockResolvedValue({ ok: true, liked: false });
    render(
      <PostActions postId={7} likes={8} title="제목" viewer={{ loggedIn: true, postLiked: true, postScrapped: true }} />,
    );
    expect(screen.getByRole("button", { name: "추천 8" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "스크랩됨" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "추천 8" }));
    expect(screen.getByRole("button", { name: "추천 7" })).toHaveAttribute("aria-pressed", "false");
    await waitFor(() => expect(likeAction).toHaveBeenCalledTimes(1));
  });

  it("처리 중에 다시 눌러도 서버를 한 번만 부른다", async () => {
    const pending = deferred<ToggleScrapResult>();
    scrapAction.mockReturnValue(pending.promise);
    render(<PostActions postId={7} likes={0} title="제목" viewer={MEMBER} />);
    fireEvent.click(screen.getByRole("button", { name: "스크랩" }));
    fireEvent.click(screen.getByRole("button", { name: "스크랩됨" }));
    expect(scrapAction).toHaveBeenCalledTimes(1);
    await act(async () => pending.resolve({ ok: true, scrapped: true }));
    expect(screen.getByRole("button", { name: "스크랩됨" })).toBeInTheDocument();
  });

  it("글 신고 버튼이 있다", () => {
    render(<PostActions postId={7} likes={0} title="제목" viewer={MEMBER} />);
    expect(screen.getByRole("button", { name: "글 신고" })).toBeInTheDocument();
  });

  it("uses navigator.share when available", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    setNavigator("share", share);
    render(<PostActions postId={7} likes={0} title="제목" viewer={ANON} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "공유" }));
    });
    expect(share).toHaveBeenCalledWith({ title: "제목", url: window.location.href });
  });

  it("falls back to copying the link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setNavigator("clipboard", { writeText });
    render(<PostActions postId={7} likes={0} title="제목" viewer={ANON} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "공유" }));
    });
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByRole("status")).toHaveTextContent("글 주소를 복사했어요.");
  });

  it("reports failure when neither share nor clipboard works", async () => {
    render(<PostActions postId={7} likes={0} title="제목" viewer={ANON} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "공유" }));
    });
    expect(screen.getByRole("status")).toHaveTextContent("공유하지 못했어요");
  });

  it("stays quiet when the user dismisses the share sheet", async () => {
    setNavigator("share", vi.fn().mockRejectedValue(new DOMException("cancel", "AbortError")));
    render(<PostActions postId={7} likes={0} title="제목" viewer={ANON} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "공유" }));
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
