import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { CourseRevisionNotice } from "./CourseRevisionNotice";
import { RoadmapStatus } from "./RoadmapStatus";
import type { CourseProgressInput } from "./course-progress";

const lessons = [
  { id: "old-1", slug: "s-old-1", title: "옛 강의", order: 1 },
  { id: "new-1", slug: "s-new-1", title: "새 강의", order: 2, code: "0" },
  { id: "opt-1", slug: "s-opt-1", title: "선택 강의", order: 101, code: "M1", track: "optional" as const },
];

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 2,
  orders: [1, 2],
  optionalOrders: [101],
  lessons,
};

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("CourseRevisionNotice", () => {
  it("배지가 없으면 아무것도 그리지 않는다", () => {
    const { container } = render(<CourseRevisionNotice input={input} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("배지를 받았고 새 강이 남았으면 안내 띠와 새 강 링크를 보여 준다(배지는 유지)", () => {
    act(() => {
      progressStore.completeLesson("beginner", "old-1");
      progressStore.awardBadge("beginner");
    });
    render(<CourseRevisionNotice input={input} />);
    expect(screen.getByRole("note", { name: "초급 코스 개편 안내" })).toBeInTheDocument();
    expect(screen.getByText(/2강 중 1강을/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "0번 카드 · 새 강의" })).toHaveAttribute("href", "/courses/beginner/s-new-1");
    // 선택 강의는 목록에 나오지 않는다
    expect(screen.queryByRole("link", { name: /선택 강의/ })).toBeNull();
    expect(progressStore.getSnapshot().badges.beginner).toBeDefined();
  });

  it("남은 코어 강의를 모두 끝내면 사라진다", () => {
    act(() => {
      progressStore.completeLesson("beginner", "old-1");
      progressStore.completeLesson("beginner", "new-1");
      progressStore.awardBadge("beginner");
    });
    const { container } = render(<CourseRevisionNotice input={input} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("RoadmapStatus 선택 모듈", () => {
  const outline = [
    { order: 1, title: "옛 강의", goal: "g", minutes: 5, quizCount: 2 },
    { order: 2, title: "새 강의", goal: "g", minutes: 5, quizCount: 2, code: "0", isCard: true },
    { order: 101, title: "선택 강의", goal: "g", minutes: 5, quizCount: 2, track: "optional" as const, code: "M1" },
  ];

  it("번호는 코드로, 선택 모듈은 따로 묶어 보여 준다", () => {
    render(<RoadmapStatus course={{ title: "초급 코스", outline }} input={input} />);
    expect(screen.getByRole("link", { name: /^0번 카드 / })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^선택 M1 / })).toHaveAttribute("href", "/courses/beginner/s-opt-1");
    expect(screen.getByRole("heading", { name: "선택 모듈" })).toBeInTheDocument();
    expect(screen.getByText(/수료에는 들어가지 않아요/)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "초급 코스 선택 모듈" })).toBeInTheDocument();
  });

  it("선택 강의는 앞 강의가 안 끝나도 '이전 강의를 먼저' 안내를 받지 않는다", () => {
    render(<RoadmapStatus course={{ title: "초급 코스", outline }} input={input} />);
    expect(screen.getAllByText("앞 강의를 먼저 하면 좋아요")).toHaveLength(1);
  });
});
