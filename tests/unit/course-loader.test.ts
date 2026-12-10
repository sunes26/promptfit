import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const FIXTURE = path.join("tests", "fixtures", "content-courses");
const MISMATCH = path.join("tests", "fixtures", "content-course-mismatch");

async function loadContentModule(dir: string) {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", dir);
  return import("@/lib/content");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("코스 로더(코스별 course.json)", () => {
  it("content/courses/<코스>/course.json을 모두 읽고 정해진 순서로 돌려준다", async () => {
    const { getAllCourses } = await loadContentModule(FIXTURE);
    expect(getAllCourses().map((c) => c.slug)).toEqual(["alpha", "beta", "secret"]);
  });

  it("실제 콘텐츠: 4개 코스가 초급·중급·고급·전문가 순서다", async () => {
    const { getAllCourses } = await loadContentModule("content");
    const courses = getAllCourses();
    expect(courses.map((c) => c.slug)).toEqual(["beginner", "intermediate", "advanced", "expert"]);
    expect(courses.map((c) => c.level)).toEqual(["초급", "중급", "고급", "전문가"]);
    expect(courses.map((c) => c.status)).toEqual(["open", "open", "open", "open"]);
    expect(courses.map((c) => c.visibility)).toEqual(["public", "public", "public", "public"]);
  });

  it("숨김 코스는 getVisibleCourses에서 빠진다", async () => {
    const { getVisibleCourses } = await loadContentModule(FIXTURE);
    expect(getVisibleCourses().map((c) => c.slug)).toEqual(["alpha", "beta"]);
  });

  it("실제 콘텐츠: 공개된 전문가 코스는 목록에 있고 getCourse로 찾는다", async () => {
    const { getVisibleCourses, getCourse } = await loadContentModule("content");
    expect(getVisibleCourses().map((c) => c.slug)).toEqual(["beginner", "intermediate", "advanced", "expert"]);
    expect(getCourse("expert")?.slug).toBe("expert");
    expect(getCourse("beginner")?.slug).toBe("beginner");
  });

  it("숨김 코스의 강의는 getLessons가 내주지 않는다", async () => {
    const { getLessons } = await loadContentModule(FIXTURE);
    expect(getLessons("alpha").map((l) => l.slug)).toEqual(["alpha-lesson"]);
    expect(getLessons("secret")).toEqual([]);
    expect(getLessons().map((l) => l.slug)).toEqual(["alpha-lesson"]);
  });

  it("고급 코스의 next는 공개된 전문가 코스로 이어진다", async () => {
    const { getCourse } = await loadContentModule("content");
    const advanced = getCourse("advanced");
    expect(advanced?.next).toBe("expert");
    expect(advanced?.next ? getCourse(advanced.next)?.slug : undefined).toBe("expert");
  });

  it("폴더 이름과 slug가 다르면 멈춘다", async () => {
    const { getAllCourses } = await loadContentModule(MISMATCH);
    expect(() => getAllCourses()).toThrow(/폴더 이름과 slug가 달라요/);
  });
});
