import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import type { CourseMeta } from "@/lib/content/schema";
import { CourseCard } from "./CourseCard";
import { courseMetaText } from "./course-stats";

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

const base: CourseMeta = {
  id: "beginner",
  slug: "beginner",
  level: "초급",
  title: "초급 코스",
  status: "open",
  visibility: "public",
  summary: "AI를 처음 쓰는 분을 위한 코스예요.",
  description: "AI를 처음 쓰는 분을 위한 코스예요. 순서대로 들어요.",
  outcomes: [
    { title: "질문하기", detail: "a" },
    { title: "다듬기", detail: "b" },
    { title: "확인하기", detail: "c" },
    { title: "지키기", detail: "d" },
  ],
  outline: [
    { order: 1, title: "하나", goal: "g", minutes: 6, quizCount: 2 },
    { order: 2, title: "둘", goal: "g", minutes: 14, quizCount: 3 },
  ],
  next: null,
};

describe("CourseCard", () => {
  it("공개 코스는 제목이 코스 링크이고 강의 수·무료·시작 전을 보여 준다", () => {
    render(<CourseCard course={base} />);
    expect(screen.getByRole("link", { name: "초급 코스" })).toHaveAttribute("href", "/courses/beginner");
    expect(screen.getByText("강의 2개")).toBeInTheDocument();
    expect(screen.getByText("강의당 10분 안팎")).toBeInTheDocument();
    expect(screen.getByText("무료")).toBeInTheDocument();
    expect(screen.getByText("시작 전")).toBeInTheDocument();
    expect(screen.queryByText("준비 중")).toBeNull();
  });

  it("진도가 있으면 퍼센트로 보여 준다", () => {
    act(() => progressStore.completeLesson("beginner", "l1"));
    render(<CourseCard course={base} lessons={[{ id: "l1", slug: "s1", title: "하나", order: 1 }]} />);
    expect(screen.getByText("50% 진행했어요")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "초급 코스 진행률" })).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
  });

  it("준비 중 코스는 알림 버튼과 준비 중 표시를 보여 준다", () => {
    render(<CourseCard course={{ ...base, status: "coming-soon" }} />);
    expect(screen.getByRole("button", { name: "공개되면 알림 받기" })).toBeInTheDocument();
    expect(screen.getByText("준비 중")).toBeInTheDocument();
    expect(screen.getByText("강의 2개")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("메타 문구를 강의 수와 퀴즈 합계로 계산한다", () => {
    expect(courseMetaText({ ...base, status: "coming-soon" })).toBe("2강 · 준비 중");
  });
});
