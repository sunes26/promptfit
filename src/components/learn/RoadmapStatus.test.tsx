import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import type { CourseProgressInput } from "./course-progress";
import { RoadmapStatus } from "./RoadmapStatus";

const outline = [1, 2, 3, 4].map((order) => ({
  order,
  title: `강의${order}`,
  goal: "목표",
  minutes: 5,
  quizCount: 2,
}));

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 4,
  orders: [1, 2, 3, 4],
  lessons: [1, 2, 3].map((order) => ({ id: `l${order}`, slug: `s${order}`, title: `강의${order}`, order })),
};

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("RoadmapStatus", () => {
  it("손님: 1강이 시작점이고 2강에 잠금 안내가 붙지만 링크는 모두 열려 있다", () => {
    render(<RoadmapStatus course={{ title: "초급 코스", outline }} input={input} />);
    expect(screen.getByRole("link", { name: /^1강 시작하기/ })).toHaveAttribute(
      "href",
      "/courses/beginner/s1",
    );
    expect(screen.getAllByText("앞 강의를 먼저 하면 좋아요")).toHaveLength(1);
    expect(screen.getByRole("link", { name: /^3강 보기/ })).toHaveAttribute(
      "href",
      "/courses/beginner/s3",
    );
    expect(screen.getByText("곧 공개")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^4강/ })).toBeNull();
  });

  it("1강을 마치면 완료 표시, 2강이 이어서 듣기, 3강에 안내가 붙는다", () => {
    act(() => progressStore.completeLesson("beginner", "l1"));
    render(<RoadmapStatus course={{ title: "초급 코스", outline }} input={input} />);
    expect(screen.getByText("완료")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^1강 다시 보기/ })).toHaveAttribute("href", "/courses/beginner/s1");
    expect(screen.getByRole("link", { name: /^2강 이어서 듣기/ })).toBeInTheDocument();
    expect(screen.getAllByText("앞 강의를 먼저 하면 좋아요")).toHaveLength(1);
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("2강");
  });
});
