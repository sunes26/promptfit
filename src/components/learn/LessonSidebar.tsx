import Link from "next/link";
import clsx from "clsx";
import type { CourseMeta, PublicLesson } from "@/lib/content";

export interface LessonSidebarProps {
  course: CourseMeta;
  lessons: readonly PublicLesson[];
  currentSlug: string;
  /** aside: PC 왼쪽 열 / inline: 모바일에서 접어 두는 목록 */
  variant: "aside" | "inline";
}

function OutlineList({ course, lessons, currentSlug }: Omit<LessonSidebarProps, "variant">) {
  return (
    <ol className="flex flex-col gap-1">
      {course.outline.map((item) => {
        const lesson = lessons.find((l) => l.order === item.order);
        const current = lesson?.slug === currentSlug;
        const meta = `${lesson?.minutes ?? item.minutes}분 · 퀴즈 ${lesson?.quiz.length ?? item.quizCount}문항`;
        const body = (
          <>
            <span
              aria-hidden="true"
              className={clsx(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-label font-semibold",
                current
                  ? "border-2 border-accent bg-bg-card text-accent"
                  : "bg-border-default text-text-secondary",
              )}
            >
              {item.order}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={clsx(
                  "block text-body-sm",
                  current && "font-semibold",
                  lesson ? "text-text-primary" : "text-text-tertiary",
                )}
              >
                {item.title}
              </span>
              <span className="block text-caption text-text-tertiary">
                {lesson ? meta : "곧 공개"}
              </span>
            </span>
          </>
        );
        const cls = clsx(
          "flex min-h-11 gap-3 rounded-card px-3 py-3",
          current ? "bg-accent-weak" : lesson && "hover:bg-bg-card",
        );
        return (
          <li key={item.order}>
            {lesson ? (
              <Link
                href={`/courses/${course.slug}/${lesson.slug}`}
                aria-current={current ? "page" : undefined}
                className={cls}
              >
                {body}
              </Link>
            ) : (
              <div className={cls}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function LessonSidebar({ variant, ...rest }: LessonSidebarProps) {
  const label = `${rest.course.title} 강의 목록`;
  if (variant === "inline") {
    return (
      <details className="mb-6 rounded-card border border-border-default bg-bg-surface lg:hidden">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-body-sm font-semibold">
          {label}
        </summary>
        <nav aria-label={label} className="px-2 pb-3">
          <OutlineList {...rest} />
        </nav>
      </details>
    );
  }
  return (
    <aside className="hidden w-[290px] shrink-0 border-r border-border-default bg-bg-surface lg:block">
      <nav aria-label={label} className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto p-3 pt-6">
        <p className="px-3 pb-3 text-body-sm font-semibold text-text-primary">{rest.course.title}</p>
        <OutlineList {...rest} />
      </nav>
    </aside>
  );
}
