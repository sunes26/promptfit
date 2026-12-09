import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { allLessonParams, lessonMetadata, resolveLesson, type ResolvedLesson } from "@/app/courses/[course]/[lesson]/_data";
import { isCourseIndexable } from "@/lib/seo/indexable";

const first = allLessonParams()[0];
const resolved = resolveLesson(first.course, first.lesson);

function withCourse(patch: Partial<ResolvedLesson["course"]>): ResolvedLesson {
  return { ...resolved, course: { ...resolved.course, ...patch } };
}

describe("lessonMetadata robots", () => {
  it("leaves robots unset for lessons of an open, visible course", () => {
    const open = withCourse({ status: "open", visibility: "public" });
    expect(isCourseIndexable(open.course)).toBe(true);
    expect(lessonMetadata(open).robots).toBeUndefined();
  });

  it("marks lessons of a coming-soon course noindex, like the course page", () => {
    const soon = withCourse({ status: "coming-soon" });
    expect(lessonMetadata(soon).robots).toEqual({ index: false, follow: true });
  });

  it("marks lessons of a hidden course noindex", () => {
    const hidden = withCourse({ status: "open", visibility: "hidden" });
    expect(lessonMetadata(hidden).robots).toEqual({ index: false, follow: true });
  });
});
