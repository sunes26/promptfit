import Link from "next/link";
import type { CourseMeta } from "@/lib/content/schema";
import { RoadmapStep } from "./RoadmapStep";

export interface CourseRoadmapProps {
  course: CourseMeta;
  /** 공개된 강의: 강의 순서 → slug */
  lessonSlugs: Readonly<Record<number, string>>;
}

const linkClass =
  "inline-flex min-h-11 items-center rounded-control border border-border-strong bg-bg-card px-4 text-body-sm font-semibold text-text-primary hover:bg-bg-surface";

export function CourseRoadmap({ course, lessonSlugs }: CourseRoadmapProps) {
  const last = course.outline.length - 1;
  return (
    <ol aria-label={`${course.title} 로드맵`} className="mt-8">
      {course.outline.map((item, index) => {
        const slug = lessonSlugs[item.order];
        return (
          <RoadmapStep
            key={item.order}
            order={item.order}
            title={item.title}
            goal={item.goal}
            meta={`${item.minutes}분 · 퀴즈 ${item.quizCount}문항`}
            status="todo"
            isLast={index === last}
            lockedLabel="곧 공개"
            action={
              slug ? (
                <Link href={`/courses/${course.slug}/${slug}`} className={linkClass}>
                  {item.order}강 보기
                </Link>
              ) : undefined
            }
          />
        );
      })}
    </ol>
  );
}
