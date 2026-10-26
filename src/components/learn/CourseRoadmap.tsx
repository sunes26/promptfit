import type { CourseMeta } from "@/lib/content/schema";
import type { LessonRef } from "./course-progress";
import { RoadmapStatus } from "./RoadmapStatus";

export interface CourseRoadmapProps {
  course: CourseMeta;
  /** 공개된 강의, 순서대로 */
  lessons: readonly LessonRef[];
}

/** 정적으로 만든 로드맵. 완료·이어서 듣기 표시는 클라이언트(RoadmapStatus)가 얹는다. */
export function CourseRoadmap({ course, lessons }: CourseRoadmapProps) {
  return (
    <RoadmapStatus
      course={{ title: course.title, outline: course.outline }}
      input={{
        courseId: course.slug,
        courseSlug: course.slug,
        courseTitle: course.title,
        total: course.outline.length,
        orders: course.outline.map((o) => o.order),
        lessons,
      }}
    />
  );
}
