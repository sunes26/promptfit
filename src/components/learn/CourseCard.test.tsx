import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { CourseMeta } from "@/lib/content/schema";
import { CourseCard } from "./CourseCard";
import { courseMetaText } from "./course-stats";

afterEach(cleanup);

const base: CourseMeta = {
  id: "beginner",
  slug: "beginner",
  level: "초급",
  title: "초급 코스",
  status: "open",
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
  it("공개 코스는 자세히 보기 링크와 '외 N가지'를 보여 준다", () => {
    render(<CourseCard course={base} />);
    expect(screen.getByRole("link", { name: "코스 자세히 보기" })).toHaveAttribute("href", "/courses/beginner");
    expect(screen.getByText("외 2가지")).toBeInTheDocument();
    expect(screen.getByText("2강 · 강의당 10분 안팎 · 퀴즈 5문항")).toBeInTheDocument();
    expect(screen.queryByText("준비 중")).toBeNull();
  });

  it("준비 중 코스는 알림 버튼과 준비 중 표시를 보여 준다", () => {
    render(<CourseCard course={{ ...base, status: "coming-soon" }} />);
    expect(screen.getByRole("link", { name: "공개되면 알림 받기" })).toHaveAttribute("href", "#course-request");
    expect(screen.getByText("준비 중")).toBeInTheDocument();
    expect(screen.getByText("2강 · 준비 중")).toBeInTheDocument();
  });

  it("메타 문구를 강의 수와 퀴즈 합계로 계산한다", () => {
    expect(courseMetaText({ ...base, status: "coming-soon" })).toBe("2강 · 준비 중");
  });
});
