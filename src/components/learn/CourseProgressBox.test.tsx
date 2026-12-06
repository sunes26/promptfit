import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import type { CourseProgressInput } from "./course-progress";
import { CourseProgressBox } from "./CourseProgressBox";

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 3,
  orders: [1, 2, 3],
  lessons: [1, 2, 3].map((order) => ({ id: `l${order}`, slug: `s${order}`, title: `강의${order}`, order })),
};

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("CourseProgressBox", () => {
  it("손님은 1강 시작하기만 보여 준다", () => {
    render(<CourseProgressBox input={input} />);
    expect(screen.getByRole("link", { name: "1강 시작하기" })).toHaveAttribute("href", "/courses/beginner/s1");
    expect(screen.queryByRole("link", { name: "처음부터" })).toBeNull();
    expect(screen.getByText("0 / 3강 완료")).toBeInTheDocument();
  });

  it("진도가 있으면 이어서 듣기와 처음부터를 함께 보여 준다", () => {
    act(() => progressStore.completeLesson("beginner", "l1"));
    render(<CourseProgressBox input={input} />);
    expect(screen.getByRole("link", { name: "2강 이어서 듣기" })).toHaveAttribute("href", "/courses/beginner/s2");
    expect(screen.getByRole("link", { name: "처음부터" })).toHaveAttribute("href", "/courses/beginner/s1");
    expect(screen.getByText("1 / 3강 완료")).toBeInTheDocument();
  });
});
