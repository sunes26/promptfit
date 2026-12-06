import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { ContinueBand } from "./ContinueBand";
import type { CourseProgressInput } from "./course-progress";

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 10,
  orders: [1, 2, 3],
  lessons: [
    { id: "l1", slug: "what-is-ai", title: "AI는 무엇인가", order: 1 },
    { id: "l2", slug: "first-chat", title: "첫 대화", order: 2 },
    { id: "l3", slug: "be-specific", title: "좋은 질문의 기본: 구체적으로 묻기", order: 3 },
  ],
};

function renderBand() {
  return render(
    <ContinueBand input={input} levelLabel="초급" courseTotal={3} startHref="/courses/beginner/what-is-ai" />,
  );
}

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("ContinueBand", () => {
  it("진도가 없으면 손님용 안내를 보여 준다", () => {
    renderBand();
    expect(screen.getByRole("heading", { name: "처음이라면 여기서 시작해요" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "코스 시작" })).toHaveAttribute(
      "href",
      "/courses/beginner/what-is-ai",
    );
  });

  it("진도가 있으면 멈춘 곳과 학습 기록을 보여 준다", () => {
    act(() => {
      progressStore.markTabSeen(
        "beginner",
        { id: "l1", slug: "what-is-ai", title: "AI는 무엇인가", order: 1 },
        "quiz",
      );
      progressStore.completeLesson("beginner", "l1");
      progressStore.completeLesson("beginner", "l2");
      progressStore.markTabSeen(
        "beginner",
        { id: "l3", slug: "be-specific", title: "좋은 질문의 기본: 구체적으로 묻기", order: 3 },
        "practice",
      );
    });
    renderBand();
    expect(
      screen.getByRole("heading", { name: "초급 3강 · 좋은 질문의 기본: 구체적으로 묻기" }),
    ).toBeInTheDocument();
    expect(screen.getByText("「따라 하기」 탭에서 멈췄어요.")).toBeInTheDocument();
    expect(screen.getByText("초급 코스 2 / 10강 완료")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "이어서 듣기" })).toHaveAttribute(
      "href",
      "/courses/beginner/be-specific#practice",
    );
    expect(screen.getByText("0 / 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "학습 기록 자세히 보기" })).toHaveAttribute("href", "/me");
  });
});
