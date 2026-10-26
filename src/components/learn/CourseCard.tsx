import { Check } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CourseCardProgress } from "./CourseCardProgress";
import type { LessonRef } from "./course-progress";
import { WaitlistButton } from "./WaitlistButton";
import { LevelTag } from "@/components/ui/Tag";
import type { CourseMeta } from "@/lib/content/schema";
import { courseMetaText, toTagLevel } from "./course-stats";

const SHOWN_OUTCOMES = 2;

export interface CourseCardProps {
  course: CourseMeta;
  /** 공개된 강의 목록. 진도 점을 칠할 때 쓴다. */
  lessons?: readonly LessonRef[];
}

export function CourseCard({ course, lessons }: CourseCardProps) {
  const open = course.status === "open";
  const shown = course.outcomes.slice(0, SHOWN_OUTCOMES);
  const rest = course.outcomes.length - shown.length;
  const headingId = `course-${course.slug}-title`;

  return (
    <article
      aria-labelledby={headingId}
      className="flex h-full flex-col rounded-card border border-border-default bg-bg-card p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <LevelTag level={toTagLevel(course.level)} />
        {open ? null : <Badge>준비 중</Badge>}
      </div>
      <h2 id={headingId} className="mt-4 text-h3 font-bold text-text-primary">
        {course.title}
      </h2>
      <p className="mt-3 text-body-sm text-text-secondary">{course.summary}</p>
      <p className="mt-4 text-caption text-text-secondary">{courseMetaText(course)}</p>

      <CourseCardProgress course={course} lessons={lessons} />

      <div className="mt-5 border-t border-border-default pt-4">
        <p className="text-caption font-semibold text-text-secondary">수료하면 할 수 있어요</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {shown.map((o) => (
            <li key={o.title} className="flex items-start gap-2 text-body-sm text-text-primary">
              <Check aria-hidden="true" strokeWidth={2} className="mt-1 size-4 shrink-0 text-success" />
              {o.title}
            </li>
          ))}
        </ul>
        {rest > 0 ? <p className="mt-2 text-caption text-text-tertiary">외 {rest}가지</p> : null}
      </div>

      <div className="mt-auto pt-6">
        {open ? (
          <Button href={`/courses/${course.slug}`} className="w-full">
            코스 자세히 보기
          </Button>
        ) : (
          <WaitlistButton courseId={course.slug} />
        )}
      </div>
    </article>
  );
}
