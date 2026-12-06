import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import type { CourseProgressInput } from "./course-progress";
import { CourseCompleteView, type NextCourseInfo } from "./CourseCompleteView";

const lessons = [
  { id: "l1", slug: "what-is-ai", title: "AI는 무엇인가", order: 1 },
  { id: "l2", slug: "first-chat", title: "첫 대화", order: 2 },
];

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 2,
  orders: [1, 2],
  lessons,
};

const outline = [
  { order: 1, title: "AI는 무엇인가", quizCount: 3 },
  { order: 2, title: "첫 대화", quizCount: 2 },
];

const closedNext: NextCourseInfo = {
  id: "intermediate",
  slug: "intermediate",
  title: "중급 코스",
  summary: "기법을 익혀요",
  open: false,
};

function finishCourse() {
  act(() => {
    progressStore.recordQuiz("beginner", "l1", { answers: {}, correctIds: ["a", "b", "c"], allCorrect: true });
    progressStore.completeLesson("beginner", "l1");
    progressStore.recordQuiz("beginner", "l2", { answers: {}, correctIds: ["a"], allCorrect: false });
    progressStore.completeLesson("beginner", "l2");
  });
}

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("CourseCompleteView", () => {
  it("수료 전이면 진행률과 이어서 듣기를 보여 준다", () => {
    render(<CourseCompleteView input={input} outline={outline} />);
    expect(screen.getByRole("heading", { name: "아직 수료 전이에요" })).toBeInTheDocument();
  });

  it("수료하면 정답률과 통과한 퀴즈 개수, 강의별 기록 표를 보여 준다", () => {
    finishCourse();
    render(<CourseCompleteView input={input} outline={outline} />);
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("통과한 퀴즈 4/5문항")).toBeInTheDocument();

    const table = screen.getByRole("table", { name: "강의별 퀴즈 점수와 완료일" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]!).getByRole("link", { name: "AI는 무엇인가" })).toHaveAttribute(
      "href",
      "/courses/beginner/what-is-ai",
    );
    expect(within(rows[1]!).getByText("3/3")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("1/2")).toBeInTheDocument();
  });

  it("다음 코스가 준비 중이면 '다음 코스 보기' 대신 알림 신청 버튼을 보여 준다", () => {
    finishCourse();
    render(<CourseCompleteView input={input} outline={outline} next={closedNext} />);
    expect(screen.queryByRole("link", { name: "다음 코스 보기" })).toBeNull();
    const button = screen.getByRole("button", { name: "공개되면 알림 받기" });
    act(() => button.click());
    expect(progressStore.getSnapshot().waitlist).toContain("intermediate");
  });

  it("다음 코스가 열려 있으면 바로 가는 링크를 보여 준다", () => {
    finishCourse();
    render(<CourseCompleteView input={input} outline={outline} next={{ ...closedNext, open: true }} />);
    expect(screen.getByRole("link", { name: "다음 코스 보기" })).toHaveAttribute("href", "/courses/intermediate");
    expect(screen.queryByRole("button", { name: "공개되면 알림 받기" })).toBeNull();
  });
});
