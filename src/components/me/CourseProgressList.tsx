import Image from "next/image";
import Link from "next/link";
import type { ProgressState } from "@/lib/progress";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { IMAGES, type SiteImage } from "@/lib/images";
import { courseHref, progressOf, type CourseProgressValue } from "./stats";
import type { MeCourse } from "./types";

interface Thumb {
  image: SiteImage;
  tint: string;
}

/** 4안 34:54 순서대로 돌려 쓴다: 말풍선(라벤더), 클립보드(민트), 계단(파랑). */
const THUMBS: readonly Thumb[] = [
  { image: IMAGES.chatBubbles, tint: "bg-bg-lavender" },
  { image: IMAGES.checklist, tint: "bg-bg-mint" },
  { image: IMAGES.bannerStairs, tint: "bg-accent" },
];

function statusText(course: MeCourse, p: CourseProgressValue): string {
  if (!course.open) return "준비 중";
  if (p.done === 0) return "시작 전";
  return `${p.done} / ${p.total}강${p.complete ? " · 수료" : ""}`;
}

interface CourseRowProps {
  course: MeCourse;
  state: ProgressState;
  thumb: Thumb;
}

function CourseRow({ course, state, thumb }: CourseRowProps) {
  const p = progressOf(state, course);
  return (
    <li>
      <Link
        href={courseHref(state, course)}
        className="flex h-full items-center gap-3.5 rounded-card border border-border-default bg-bg-card p-3.5 transition-colors hover:border-accent-border md:gap-4 md:rounded-[18px] md:p-5"
      >
        <span className={`relative size-16 shrink-0 overflow-hidden rounded-button md:size-[84px] md:rounded-card ${thumb.tint}`}>
          <Image src={thumb.image.src} alt="" fill sizes="84px" className="object-cover" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2 md:gap-2.5">
          <span className="text-body-sm font-bold text-text-primary md:text-[1.0625rem] md:leading-tight">
            {course.title}
          </span>
          <ProgressBar
            value={course.open ? p.done : 0}
            max={Math.max(p.total, 1)}
            label={`${course.title} 진도`}
            className="max-w-[210px] md:max-w-[180px]"
          />
          <span className="text-label text-text-secondary">{statusText(course, p)}</span>
        </span>
      </Link>
    </li>
  );
}

export interface CourseProgressListProps {
  courses: readonly MeCourse[];
  state: ProgressState;
}

export function CourseProgressList({ courses, state }: CourseProgressListProps) {
  return (
    <ul className="grid gap-2.5 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
      {courses.map((course, i) => (
        <CourseRow key={course.id} course={course} state={state} thumb={THUMBS[i % THUMBS.length]} />
      ))}
    </ul>
  );
}
