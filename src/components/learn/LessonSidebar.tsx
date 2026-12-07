import Link from "next/link";
import clsx from "clsx";
import type { CourseMeta, PublicLesson } from "@/lib/content";
import { DoneText, LessonMark } from "./LessonSidebarMarks";

export interface LessonSidebarProps {
  course: CourseMeta;
  lessons: readonly PublicLesson[];
  currentSlug: string;
  /** aside: PC 왼쪽 열 / inline: 모바일 목차(위 띠에서 펼침) 안의 목록 */
  variant: "aside" | "inline";
}

type ListProps = Omit<LessonSidebarProps, "variant">;

function OutlineItem({ course, lessons, currentSlug, item }: ListProps & { item: CourseMeta["outline"][number] }) {
  const lesson = lessons.find((l) => l.order === item.order);
  const current = lesson?.slug === currentSlug;
  const body = (
    <>
      <LessonMark lesson={lesson} text={item.code ?? item.order} current={current} />
      <span className="min-w-0 flex-1">
        <DoneText lesson={lesson} />
        {item.title}
        {lesson ? null : <span className="block text-label text-text-tertiary">곧 공개</span>}
      </span>
    </>
  );
  const cls = clsx(
    "flex min-h-11 gap-2.5 rounded-control px-3.5 py-3 text-body-sm leading-normal",
    current && "bg-accent-weak font-bold text-accent-strong",
    !current && (lesson ? "font-medium text-text-primary hover:bg-bg-surface" : "text-text-tertiary"),
  );
  return (
    <li>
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
}

function OutlineList(props: ListProps) {
  const core = props.course.outline.filter((o) => o.track !== "optional");
  const optional = props.course.outline.filter((o) => o.track === "optional");
  return (
    <>
      <ol className="flex flex-col gap-1">
        {core.map((item) => (
          <OutlineItem key={item.order} {...props} item={item} />
        ))}
      </ol>
      {optional.length > 0 ? (
        <>
          <p className="px-3.5 pb-1.5 pt-4 text-caption font-bold text-text-tertiary">선택 모듈</p>
          <ol className="flex flex-col gap-1">
            {optional.map((item) => (
              <OutlineItem key={item.order} {...props} item={item} />
            ))}
          </ol>
        </>
      ) : null}
    </>
  );
}

/** 강의 목록(시안 31:276). PC는 왼쪽 고정 열, 모바일은 위 띠의 "목차"를 펼치면 보인다. */
export function LessonSidebar({ variant, ...rest }: LessonSidebarProps) {
  const label = `${rest.course.title} 강의 목록`;
  if (variant === "inline") {
    return (
      <nav aria-label={label} className="pb-3">
        <OutlineList {...rest} />
      </nav>
    );
  }
  return (
    <aside className="hidden lg:block">
      <nav aria-label={label} className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
        <p className="px-3.5 pb-1.5 text-caption font-bold text-text-tertiary">강의 목록</p>
        <OutlineList {...rest} />
      </nav>
    </aside>
  );
}
