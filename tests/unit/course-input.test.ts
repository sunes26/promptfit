import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildCourseProgressInput, coreOutline, optionalOutline, toLessonRef } from "@/components/learn/course-input";
import { courseMetaParts, lessonCount, optionalCount, quizTotal } from "@/components/learn/course-stats";
import { lessonLabel } from "@/components/learn/lesson-label";
import { nextInTrack } from "@/app/courses/[course]/[lesson]/_data";
import type { PublicLesson } from "@/lib/content";

const outline = [
  { order: 1, title: "a", goal: "g", minutes: 5, quizCount: 3 },
  { order: 2, title: "b", goal: "g", minutes: 6, quizCount: 3, code: "0", isCard: true },
  { order: 101, title: "m", goal: "g", minutes: 7, quizCount: 2, track: "optional" as const, code: "M1" },
];
const course = { slug: "c", title: "코스", status: "open" as const, outline };

describe("buildCourseProgressInput", () => {
  it("수료 기준(total·orders)은 코어만, 선택은 optionalOrders로 분리한다", () => {
    expect(buildCourseProgressInput(course, [])).toEqual({
      courseId: "c",
      courseSlug: "c",
      courseTitle: "코스",
      total: 2,
      orders: [1, 2],
      optionalOrders: [101],
      lessons: [],
    });
    expect(coreOutline(course)).toHaveLength(2);
    expect(optionalOutline(course)).toHaveLength(1);
  });

  it("선택 강의가 없으면 optionalOrders를 넣지 않는다", () => {
    const input = buildCourseProgressInput({ ...course, outline: outline.slice(0, 2) }, []);
    expect("optionalOrders" in input).toBe(false);
  });
});

describe("toLessonRef", () => {
  it("비어 있는 선택 필드는 넣지 않는다", () => {
    expect(toLessonRef({ id: "i", slug: "s", title: "t", order: 1, legacyIds: [] })).toEqual({
      id: "i",
      slug: "s",
      title: "t",
      order: 1,
    });
  });
  it("code·track·legacyIds를 옮긴다", () => {
    expect(toLessonRef({ id: "i", slug: "s", title: "t", order: 101, code: "M1", track: "optional", legacyIds: ["x"] })).toEqual({
      id: "i",
      slug: "s",
      title: "t",
      order: 101,
      code: "M1",
      track: "optional",
      legacyIds: ["x"],
    });
  });
});

describe("코스 통계는 코어만 센다", () => {
  it("강의 수·퀴즈 수·메타 문구", () => {
    expect(lessonCount(course)).toBe(2);
    expect(optionalCount(course)).toBe(1);
    expect(quizTotal(course)).toBe(6);
    expect(courseMetaParts(course)[0]).toBe("강의 2개 + 선택 1개");
  });
});

describe("nextInTrack", () => {
  const l = (order: number, track: "core" | "optional"): PublicLesson => ({ order, track, slug: `s${order}` }) as PublicLesson;
  const all = [l(1, "core"), l(2, "core"), l(101, "optional"), l(102, "optional")];
  it("같은 트랙의 다음 강의만 고른다", () => {
    expect(nextInTrack(all, all[0])?.order).toBe(2);
    expect(nextInTrack(all, all[1])).toBeUndefined();
    expect(nextInTrack(all, all[2])?.order).toBe(102);
  });
  it("번호가 건너뛰어도(0번 카드·삭제) 다음 order를 고른다", () => {
    const gap = [l(1, "core"), l(3, "core")];
    expect(nextInTrack(gap, gap[0])?.order).toBe(3);
  });
});

describe("번호 표시", () => {
  it("코드가 있는 강의는 lessonLabel을 거친다", () => {
    expect(lessonLabel(toLessonRef({ id: "i", slug: "s", title: "t", order: 2, code: "0" }))).toBe("0번 카드");
  });
});
