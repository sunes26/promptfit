import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { allLessonParams, lessonCrumbs, resolveLesson } from "@/app/courses/[course]/[lesson]/_data";

describe("lessonCrumbs", () => {
  const first = allLessonParams()[0];
  const resolved = resolveLesson(first.course, first.lesson);

  it("다른 구역처럼 홈에서 시작한다", () => {
    const crumbs = lessonCrumbs(resolved);
    expect(crumbs[0]).toEqual({ name: "홈", path: "/" });
    expect(crumbs[1]).toEqual({ name: "학습 코스", path: "/courses" });
    expect(crumbs.at(-1)?.path).toBe(resolved.path);
  });

  it("한 페이지로 보기 조각을 맨 끝에 붙인다", () => {
    const crumbs = lessonCrumbs(resolved, { name: "한 페이지로 보기", path: `${resolved.path}/all` });
    expect(crumbs.at(-1)).toEqual({ name: "한 페이지로 보기", path: `${resolved.path}/all` });
  });
});
