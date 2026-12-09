import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdjacentPosts } from "./AdjacentPosts";
import { CommentList } from "./CommentList";
import { PostBody } from "./PostBody";
import { PostBreadcrumb } from "./PostBreadcrumb";
import { PostDetail } from "./PostDetail";
import { PostHeader } from "./PostHeader";
import { RelatedPosts } from "./RelatedPosts";
import { makeComment, makePost } from "./fixtures";

vi.mock("@/app/board/actions", () => ({
  togglePostLikeAction: vi.fn(),
  togglePostScrapAction: vi.fn(),
  toggleCommentLikeAction: vi.fn(),
  createCommentAction: vi.fn(),
  reportAction: vi.fn(),
  recordViewAction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  usePathname: () => "/board/7",
}));

afterEach(cleanup);

describe("PostHeader", () => {
  it("shows category, title and meta", () => {
    render(<PostHeader post={makePost()} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "ChatGPT가 같은 말만 반복해요" }),
    ).toBeInTheDocument();
    expect(screen.getByText("질문")).toBeInTheDocument();
    expect(screen.getByText("초보탈출중")).toBeInTheDocument();
    expect(screen.getByText("2026.12.09 09:41")).toBeInTheDocument();
    expect(screen.getByText("조회 1,204")).toBeInTheDocument();
    expect(screen.getByText("추천 8")).toBeInTheDocument();
    expect(screen.getByText("댓글 3")).toBeInTheDocument();
    expect(screen.queryByText(/해결/)).not.toBeInTheDocument();
  });

  it("labels notices as 공지", () => {
    render(<PostHeader post={makePost({ category: "notice" })} />);
    expect(screen.getByText("공지")).toBeInTheDocument();
  });
});

describe("PostBreadcrumb", () => {
  it("links to the board and the category list", () => {
    render(<PostBreadcrumb category="question" />);
    expect(screen.getByRole("link", { name: /게시판/ })).toHaveAttribute("href", "/board");
    expect(screen.getByRole("link", { name: "질문" })).toHaveAttribute("href", "/board?category=question");
  });

  it("does not link the category for notices", () => {
    render(<PostBreadcrumb category="notice" />);
    expect(screen.getByText("공지")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "공지" })).not.toBeInTheDocument();
  });
});

describe("PostBody", () => {
  it("renders paragraphs as <p> without a tools line", () => {
    const { container } = render(<PostBody post={makePost()} />);
    expect(screen.getByText("첫 문단입니다.").tagName).toBe("P");
    expect(screen.getByText("둘째 문단입니다.")).toBeInTheDocument();
    expect(screen.queryByText("사용한 도구")).not.toBeInTheDocument();
    expect(container.querySelector("blockquote")).toBeNull();
  });

  it("renders the prompt block only when promptBlock exists", () => {
    const { container, rerender } = render(<PostBody post={makePost({ promptBlock: "이 문장 고쳐줘" })} />);
    expect(screen.getByText("제가 보낸 프롬프트")).toBeInTheDocument();
    const block = container.querySelector("blockquote");
    expect(block).toHaveTextContent("이 문장 고쳐줘");
    expect(block?.className).toContain("border-accent");
    expect(block?.className).toContain("bg-bg-surface");
    expect(block?.className).not.toContain("font-mono");

    rerender(<PostBody post={makePost({ promptBlock: undefined })} />);
    expect(container.querySelector("blockquote")).toBeNull();
  });

  it("uses a neutral prompt label outside questions", () => {
    render(<PostBody post={makePost({ category: "prompt", promptBlock: "p" })} />);
    expect(screen.getByText("프롬프트")).toBeInTheDocument();
  });

  it("does not interpret HTML in the body", () => {
    const { container } = render(<PostBody post={makePost({ body: ["<b>굵게</b>"] })} />);
    expect(container.querySelector("b")).toBeNull();
    expect(screen.getByText("<b>굵게</b>")).toBeInTheDocument();
  });
});

describe("CommentList", () => {
  const comments = [
    makeComment({ id: 1, author: "김과장", likes: 12, body: ["첫 댓글 본문"] }),
    makeComment({
      id: 2,
      author: "초보탈출중",
      isPostAuthor: true,
      replyTo: 1,
      body: ["대댓글 본문"],
      likes: 2,
    }),
    makeComment({ id: 3, author: "밤새는고양이", body: ["일반 댓글"] }),
  ];

  it("shows the count heading and a list structure with nested replies", () => {
    render(<CommentList comments={comments} commentCount={3} />);
    expect(screen.getByRole("heading", { name: "댓글 3" })).toBeInTheDocument();
    const rootItems = screen
      .getAllByRole("listitem")
      .filter((li) => li.parentElement === screen.getAllByRole("list")[0]);
    expect(rootItems).toHaveLength(2);
    const nested = within(rootItems[0]).getByRole("list");
    expect(within(nested).getByText("대댓글 본문")).toBeInTheDocument();
    expect(within(rootItems[1]).queryByRole("list")).toBeNull();
  });

  it("tags the post author", () => {
    render(<CommentList comments={comments} commentCount={3} />);
    expect(screen.getAllByText("글쓴이")).toHaveLength(1);
    const reply = screen.getByText("대댓글 본문").closest("li");
    expect(within(reply as HTMLElement).getByText("글쓴이")).toBeInTheDocument();
  });

  it("shows an empty message when there are no comments", () => {
    render(<CommentList comments={[]} commentCount={0} />);
    expect(screen.getByText(/아직 댓글이 없어요/)).toBeInTheDocument();
  });

  it("is honest when the count is larger than the bodies we have", () => {
    render(<CommentList comments={comments} commentCount={14} />);
    expect(screen.getByRole("heading", { name: "댓글 14" })).toBeInTheDocument();
    expect(screen.getByText("댓글 11개는 아직 표시되지 않아요.")).toBeInTheDocument();
  });
});

describe("AdjacentPosts", () => {
  it("links to next (older) and previous (newer) posts", () => {
    render(
      <AdjacentPosts
        prev={makePost({ id: 9, title: "더 최신 글" })}
        next={makePost({ id: 5, title: "더 오래된 글" })}
      />,
    );
    expect(screen.getByRole("link", { name: "더 최신 글" })).toHaveAttribute("href", "/board/9");
    expect(screen.getByRole("link", { name: "더 오래된 글" })).toHaveAttribute("href", "/board/5");
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("다음글");
    expect(rows[1]).toHaveTextContent("이전글");
  });

  it("formats neighbour dates against the injected now", () => {
    const next = makePost({ id: 5, title: "다음", postedAt: "2026-12-09T09:41" });
    const { rerender } = render(<AdjacentPosts next={next} now="2026-12-09T12:00" />);
    expect(screen.getByText("09:41")).toBeInTheDocument();
    rerender(<AdjacentPosts next={next} now="2026-12-11T12:00" />);
    expect(screen.getByText("12.09")).toBeInTheDocument();
  });

  it("shows a plain message when a neighbour is missing", () => {
    render(<AdjacentPosts next={makePost({ id: 5, title: "다음" })} />);
    expect(screen.getByText("이전글이 없어요.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "이전글이 없어요." })).not.toBeInTheDocument();
  });
});

describe("RelatedPosts", () => {
  it("lists popular posts with links, and the writing guide", () => {
    render(<RelatedPosts posts={[makePost({ id: 3, title: "인기 질문", commentCount: 6 })]} noun="질문" />);
    expect(screen.getByRole("heading", { name: "같은 분류의 인기 질문" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "인기 질문" })).toHaveAttribute("href", "/board/3");
    expect(screen.getByText("댓글 6")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "글 쓰기 전에" })).toBeInTheDocument();
  });

  it("omits the popular section when empty", () => {
    render(<RelatedPosts posts={[]} noun="글" />);
    expect(screen.queryByRole("heading", { name: /인기/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "글 쓰기 전에" })).toBeInTheDocument();
  });
});

describe("PostDetail", () => {
  it("assembles the page with list and write links and no duplicate headings", () => {
    render(
      <PostDetail
        post={makePost({ comments: [makeComment()], commentCount: 1 })}
        prev={makePost({ id: 9, title: "이전 글" })}
        next={makePost({ id: 5, title: "다음 글" })}
        related={[]}
        viewer={{ loggedIn: true, postLiked: true, postScrapped: false, likedCommentIds: [1] }}
      />,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "목록" })).toHaveAttribute("href", "/board");
    expect(screen.getByRole("link", { name: "글쓰기" })).toHaveAttribute("href", "/board/write");
    expect(screen.getByRole("button", { name: "댓글 등록" })).toBeInTheDocument();
    // viewer 상태가 글·댓글 버튼까지 내려간다
    expect(screen.getByRole("button", { name: "추천 8" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "추천 0" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows login prompts instead of a comment box when no viewer is given", () => {
    render(<PostDetail post={makePost()} related={[]} />);
    expect(screen.queryByRole("button", { name: "댓글 등록" })).not.toBeInTheDocument();
    expect(screen.getByText(/댓글은 로그인하면 남길 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "추천 8" })).toHaveAttribute("aria-pressed", "false");
  });
});
