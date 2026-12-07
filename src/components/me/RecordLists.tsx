import Link from "next/link";
import { Award, CheckCircle2, type LucideIcon } from "lucide-react";
import { lessonLabel } from "@/components/learn/lesson-label";
import { effectiveRecord, effectiveStatus, type ProgressState } from "@/lib/progress";
import { formatDate } from "./format";
import type { MeCourse } from "./types";

const BOX = "rounded-card border border-border-default bg-bg-card";

interface EmptyBoxProps {
  icon: LucideIcon;
  title: string;
  text: string;
}

export function EmptyBox({ icon: Icon, title, text }: EmptyBoxProps) {
  return (
    <div className="flex min-h-36 flex-col items-start justify-center gap-1.5 rounded-card bg-bg-surface px-6 py-6">
      <Icon aria-hidden="true" strokeWidth={1.75} className="mb-1 size-6 text-text-tertiary" />
      <p className="text-body font-bold text-text-primary">{title}</p>
      <p className="text-body-sm text-text-secondary">{text}</p>
    </div>
  );
}

interface ListProps {
  courses: readonly MeCourse[];
  state: ProgressState;
}

export function CompletedList({ courses, state }: ListProps) {
  const done = courses
    .flatMap((course) =>
      course.lessons
        .filter((l) => effectiveStatus(state, l) === "done")
        .map((lesson) => ({ course, lesson, at: effectiveRecord(state, lesson)?.completedAt ?? "" })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  if (done.length === 0) {
    return (
      <EmptyBox
        icon={CheckCircle2}
        title="완료한 강의가 아직 없어요"
        text="퀴즈를 통과하고 강의를 마치면 여기에 쌓여요."
      />
    );
  }
  return (
    <ul className={`${BOX} divide-y divide-border-default`}>
      {done.map(({ course, lesson, at }) => (
        <li key={lesson.id}>
          <Link
            href={`/courses/${course.slug}/${lesson.slug}`}
            className="flex min-h-14 items-center gap-3 px-5 py-2 transition-colors hover:bg-bg-surface"
          >
            <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-5 shrink-0 text-teal" />
            <span className="min-w-0 flex-1 text-body-sm text-text-primary">
              {lessonLabel(lesson)} · {lesson.title}
            </span>
            <span className="shrink-0 text-caption text-text-secondary">{formatDate(at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function BadgeList({ courses, state }: ListProps) {
  const earned = courses.flatMap((course) => {
    const badge = state.badges[course.id];
    return badge ? [{ course, at: badge.earnedAt }] : [];
  });
  if (earned.length === 0) {
    return (
      <EmptyBox icon={Award} title="아직 받은 배지가 없어요" text="코스의 모든 강의를 마치면 수료 배지를 받아요." />
    );
  }
  return (
    <ul className={`${BOX} divide-y divide-border-default`}>
      {earned.map(({ course, at }) => (
        <li key={course.id} className="flex min-h-[72px] items-center gap-3 px-5 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-weak text-teal-strong">
            <Award aria-hidden="true" strokeWidth={1.75} className="size-5" />
          </span>
          <div>
            <p className="text-body-sm font-bold text-text-primary">{course.title} 수료</p>
            <p className="text-caption text-text-secondary">{formatDate(at)} 받음</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
