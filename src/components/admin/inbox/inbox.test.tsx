import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { InboxRow } from "@/lib/admin/queries";

vi.mock("@/lib/admin/actions/inbox", () => ({ setInboxStatusAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { INBOX_CONFIGS } from "./config";
import { InboxDetail } from "./InboxDetail";
import { InboxTable } from "./InboxTable";
import { excerpt, guessLessonFile, isSitePath } from "./lessonFile";

const contactRow: InboxRow = {
  id: 7,
  status: "new",
  adminNote: null,
  createdAt: "2026-12-01T10:00:00Z",
  handledAt: null,
  summary: "<b>안녕</b> https://evil.example\n둘째 줄",
  detail: { category: "question", replyEmail: "secret@example.com" },
};

const errorRow: InboxRow = {
  id: 3,
  status: "triaged",
  adminNote: "확인 중",
  createdAt: "2026-12-01T10:00:00Z",
  handledAt: null,
  summary: "버튼이 없어요",
  detail: { path: "/courses/beginner/02-first-chat", lastVerified: "2026-05-01", category: "screen" },
};

describe("lessonFile", () => {
  it("강의 경로만 MDX 파일로 추정한다", () => {
    expect(guessLessonFile("/courses/beginner/02-first-chat")).toBe("content/courses/beginner/02-first-chat.mdx");
    expect(guessLessonFile("/courses/beginner/02-first-chat/?a=1")).toBe("content/courses/beginner/02-first-chat.mdx");
    expect(guessLessonFile("/guides/chatgpt/start")).toBeNull();
    expect(guessLessonFile("/courses/beginner")).toBeNull();
    expect(guessLessonFile("/courses/../x/y")).toBeNull();
  });

  it("사이트 경로 판별과 요약", () => {
    expect(isSitePath("/a")).toBe(true);
    expect(isSitePath("//evil.example")).toBe(false);
    expect(isSitePath("https://evil.example")).toBe(false);
    expect(excerpt("a\n\n b", 10)).toBe("a b");
    expect(excerpt("가".repeat(70)).endsWith("…")).toBe(true);
  });
});

describe("InboxTable", () => {
  it("문의 목록에는 이메일이 나오지 않는다", () => {
    const { container } = render(
      <InboxTable kind="contact" rows={[contactRow]} selectedId={null} nowMs={Date.parse("2026-12-01T11:00:00Z")} hrefForRow={(id) => `?id=${id}`} />,
    );
    expect(container.textContent).not.toContain("secret@example.com");
    expect(screen.getByRole("columnheader", { name: "분류" })).toBeInTheDocument();
    expect(screen.getByText("사용하다 막혔어요")).toBeInTheDocument();
    expect(container.querySelector("b")).toBeNull();
  });

  it("오류 제보 경로 링크는 새 탭 + noopener", () => {
    render(<InboxTable kind="error_report" rows={[errorRow]} selectedId={null} nowMs={Date.now()} hrefForRow={(id) => `?id=${id}`} />);
    const link = screen.getByRole("link", { name: "/courses/beginner/02-first-chat" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("화면이 바뀜")).toBeInTheDocument();
  });

  it("비어 있으면 빈 상태 문구", () => {
    render(<InboxTable kind="course_request" rows={[]} selectedId={null} nowMs={0} hrefForRow={() => ""} />);
    expect(screen.getByText("이 상태의 항목이 없어요.")).toBeInTheDocument();
    expect(INBOX_CONFIGS.course_request.headers).toHaveLength(5);
  });
});

describe("InboxDetail", () => {
  it("문의 상세는 이메일을 텍스트로 보여 주고 본문을 HTML로 해석하지 않는다", () => {
    const { container } = render(<InboxDetail kind="contact" row={contactRow} closeHref="/x" />);
    expect(screen.getByText("secret@example.com")).toBeInTheDocument();
    expect(container.querySelector("a[href^='mailto:']")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("a[href*='evil']")).toBeNull();
    expect(screen.getByText(/<b>안녕<\/b>/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "스팸" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "새 문의" })).toBeDisabled();
  });

  it("오류 제보 상세에 수정할 파일 추정이 나온다", () => {
    render(<InboxDetail kind="error_report" row={errorRow} closeHref="/x" />);
    expect(screen.getByText("content/courses/beginner/02-first-chat.mdx")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "확인 중" })).toBeDisabled();
  });
});
