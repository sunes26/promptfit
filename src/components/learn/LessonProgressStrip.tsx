import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import type { CourseMeta, PublicLesson } from "@/lib/content";
import { LessonSidebar } from "./LessonSidebar";
import { StripProgress } from "./LessonSidebarMarks";

export interface LessonProgressStripProps {
  course: CourseMeta;
  lessons: readonly PublicLesson[];
  currentSlug: string;
}

/**
 * 강의 화면 맨 위 띠(시안 31:270, 모바일 35:175): 코스 이름·진행 막대·"2 / 10".
 * 모바일에서는 띠 전체가 "목차" 버튼이 되어 강의 목록을 펼친다(details, 열고 닫을 때만 움직임).
 */
export function LessonProgressStrip({ course, lessons, currentSlug }: LessonProgressStripProps) {
  const coreLessons = lessons.filter((l) => l.track !== "optional");
  const total = course.outline.filter((o) => o.track !== "optional").length;
  const label = `${course.title} 진행률`;

  return (
    <div className="border-b border-border-default bg-bg-surface">
      <Container>
        <div className="hidden min-h-12 items-center gap-4 lg:flex">
          <Link
            href={`/courses/${course.slug}`}
            className="inline-flex min-h-11 items-center text-caption font-bold text-text-primary hover:underline"
          >
            {course.title}
          </Link>
          <StripProgress lessons={coreLessons} total={total} label={label} />
        </div>
        <details className="group lg:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
            <span className="shrink-0 text-caption font-bold text-text-primary">{course.title}</span>
            <StripProgress lessons={coreLessons} total={total} label={label} decorative className="flex-1" />
            <span className="inline-flex shrink-0 items-center gap-0.5 text-caption font-bold text-accent-strong">
              목차
              <ChevronDown
                aria-hidden="true"
                strokeWidth={2}
                className="size-4 transition-transform group-open:rotate-180"
              />
            </span>
          </summary>
          <LessonSidebar variant="inline" course={course} lessons={lessons} currentSlug={currentSlug} />
        </details>
      </Container>
    </div>
  );
}
