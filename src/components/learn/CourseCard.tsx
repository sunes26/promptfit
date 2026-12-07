import Image from "next/image";
import Link from "next/link";
import type { CourseMeta } from "@/lib/content/schema";
import { CourseCardProgress } from "./CourseCardProgress";
import type { LessonRef } from "./course-progress";
import { courseMetaParts } from "./course-stats";
import { courseImage } from "./course-visual";
import { WaitlistButton } from "./WaitlistButton";

export interface CourseCardProps {
  course: CourseMeta;
  /** 공개된 강의 목록. 진행 막대를 칠할 때 쓴다. */
  lessons?: readonly LessonRef[];
  /** 첫 화면에 보이는 카드면 그림을 바로 받는다(기본은 lazy). */
  eager?: boolean;
  /** 쪽의 LCP 그림이면 eager에 더해 높은 우선순위로 받는다. */
  lcp?: boolean;
}

/** 코스 목록 카드(시안 31:52). 제목 링크가 카드 전체를 덮는다. 호버 효과는 두지 않는다. */
export function CourseCard({ course, lessons, eager = false, lcp = false }: CourseCardProps) {
  const open = course.status === "open";
  const image = courseImage(course.level);
  const headingId = `course-${course.slug}-title`;

  return (
    <article
      aria-labelledby={headingId}
      className="relative flex h-full flex-col overflow-hidden rounded-panel border border-border-default bg-bg-card shadow-card"
    >
      <div className="relative h-[150px] shrink-0 bg-bg-surface md:h-[200px]">
        <Image
          src={image.src}
          alt=""
          fill
          loading={eager || lcp ? "eager" : "lazy"}
          fetchPriority={lcp ? "high" : undefined}
          sizes="(min-width: 768px) 33vw, 100vw"
          className="object-cover object-right-bottom"
        />
        <span className="absolute left-4 top-4 rounded-full bg-bg-card px-[11px] py-1.5 text-label font-bold leading-none text-text-primary">
          {course.level}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-5 py-5 md:px-6 md:py-[22px]">
        <h3 id={headingId} className="text-h3 font-bold text-text-primary">
          <Link
            href={`/courses/${course.slug}`}
            className="after:absolute after:inset-0 after:rounded-panel after:content-['']"
          >
            {course.title}
          </Link>
        </h3>
        <p className="hidden text-body-sm text-text-secondary md:block">{course.summary}</p>
        <p className="flex flex-wrap gap-x-3.5 gap-y-1 pt-1 text-label text-text-tertiary">
          {courseMetaParts(course).map((part) => (
            <span key={part}>{part}</span>
          ))}
          {open ? (
            <span className="font-bold text-teal-strong">무료</span>
          ) : (
            <span className="font-bold text-text-secondary">준비 중</span>
          )}
        </p>
        <div className="mt-auto">
          {open ? (
            <CourseCardProgress course={course} lessons={lessons} />
          ) : (
            <WaitlistButton courseId={course.slug} className="relative z-10 pt-2" />
          )}
        </div>
      </div>
    </article>
  );
}
