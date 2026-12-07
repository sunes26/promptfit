import type { CourseMeta } from "@/lib/content/schema";

/** 공개된 코스만 검색에 노출한다. 준비 중·숨김 코스는 noindex + 사이트맵 제외. */
export function isCourseIndexable(course: Pick<CourseMeta, "status" | "visibility">): boolean {
  return course.status === "open" && course.visibility !== "hidden";
}
