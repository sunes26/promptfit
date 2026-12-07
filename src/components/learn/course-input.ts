import type { CourseMeta } from "@/lib/content/schema";
import type { CourseProgressInput, LessonRef } from "./course-progress";

/** 강의 메타 중 진도·번호 표시에 필요한 부분 */
export interface LessonRefSource {
  id: string;
  slug: string;
  title: string;
  order: number;
  code?: string;
  track?: "core" | "optional";
  legacyIds?: readonly string[];
}

/** 직렬화 가능한 최소 강의 정보. 값이 없는 선택 필드는 아예 넣지 않는다. */
export function toLessonRef(l: LessonRefSource): LessonRef {
  return {
    id: l.id,
    slug: l.slug,
    title: l.title,
    order: l.order,
    ...(l.code !== undefined ? { code: l.code } : {}),
    ...(l.track === "optional" ? { track: "optional" as const } : {}),
    ...(l.legacyIds && l.legacyIds.length > 0 ? { legacyIds: [...l.legacyIds] } : {}),
  };
}

type OutlineSource = Pick<CourseMeta, "outline">;

const isOptionalItem = (item: CourseMeta["outline"][number]): boolean => item.track === "optional";

/** 수료 기준 강의(코어) 목록 */
export function coreOutline(course: OutlineSource): CourseMeta["outline"] {
  return course.outline.filter((o) => !isOptionalItem(o));
}

/** 선택 트랙 강의 목록(수료에 들어가지 않는다) */
export function optionalOutline(course: OutlineSource): CourseMeta["outline"] {
  return course.outline.filter(isOptionalItem);
}

/** 코스 한 곳의 진도 입력. 코어 수·순서와 선택 순서를 한 군데에서 만든다. */
export function buildCourseProgressInput(
  course: Pick<CourseMeta, "slug" | "title" | "outline">,
  lessons: readonly LessonRef[],
): CourseProgressInput {
  const core = coreOutline(course);
  const optional = optionalOutline(course);
  return {
    courseId: course.slug,
    courseSlug: course.slug,
    courseTitle: course.title,
    total: core.length,
    orders: core.map((o) => o.order),
    ...(optional.length > 0 ? { optionalOrders: optional.map((o) => o.order) } : {}),
    lessons,
  };
}
