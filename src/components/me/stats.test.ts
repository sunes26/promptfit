import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS } from "@/lib/progress";
import type { LastPosition, ProgressState } from "@/lib/progress";
import { courseHref, latestResume, meStats } from "./stats";
import type { MeCourse } from "./types";

const courses: MeCourse[] = [
  {
    id: "beginner",
    slug: "beginner",
    title: "초급 코스",
    open: true,
    total: 3,
    lessons: [
      { id: "l1", slug: "a", title: "A", order: 1 },
      { id: "l2", slug: "b", title: "B", order: 2 },
    ],
  },
  { id: "advanced", slug: "advanced", title: "고급 코스", open: false, total: 4, lessons: [] },
];

function pos(lessonSlug: string, at: string, tab: LastPosition["tab"] = "concept"): LastPosition {
  return { lessonId: lessonSlug, lessonSlug, lessonTitle: lessonSlug, order: 2, tab, at };
}

describe("meStats", () => {
  it("기록이 없으면 0과 정답률 없음", () => {
    expect(meStats(EMPTY_PROGRESS)).toEqual({ completed: 0, accuracy: null, bookmarks: 0 });
  });

  it("완료 강의, 마지막 퀴즈 정답률, 북마크 수를 센다", () => {
    const state: ProgressState = {
      ...EMPTY_PROGRESS,
      lessons: {
        l1: {
          lessonId: "l1",
          courseId: "beginner",
          tabsSeen: ["quiz"],
          completedAt: "2026-10-01T00:00:00Z",
          lastQuiz: { answers: { q1: "a", q2: "b" }, correctIds: ["q1", "q2"], at: "x" },
        },
        l2: {
          lessonId: "l2",
          courseId: "beginner",
          tabsSeen: ["quiz"],
          lastQuiz: { answers: { q1: "a", q2: "b" }, correctIds: [], at: "x" },
        },
      },
      bookmarks: [{ type: "guide", id: "g", href: "/guides/g", title: "G", at: "x" }],
    };
    expect(meStats(state)).toEqual({ completed: 1, accuracy: 50, bookmarks: 1 });
  });
});

describe("latestResume", () => {
  it("가장 최근에 본 코스를 고른다", () => {
    const state: ProgressState = {
      ...EMPTY_PROGRESS,
      lastPosition: {
        beginner: pos("b", "2026-10-02T00:00:00Z"),
        advanced: pos("z", "2026-10-03T00:00:00Z"),
      },
    };
    expect(latestResume(state, courses)?.course.id).toBe("advanced");
  });

  it("기록이 없으면 null", () => {
    expect(latestResume(EMPTY_PROGRESS, courses)).toBeNull();
  });
});

describe("courseHref", () => {
  it("멈춘 곳이 있으면 그 탭으로, 없으면 코스 소개로", () => {
    const state: ProgressState = {
      ...EMPTY_PROGRESS,
      lastPosition: { beginner: pos("b", "2026-10-02T00:00:00Z", "quiz") },
    };
    expect(courseHref(state, courses[0])).toBe("/courses/beginner/b?tab=quiz");
    expect(courseHref(EMPTY_PROGRESS, courses[1])).toBe("/courses/advanced");
  });
});
