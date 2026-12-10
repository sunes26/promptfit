import Link from "next/link";
import { Award, CheckCircle2, Lock, type LucideIcon } from "lucide-react";
import { lessonLabel } from "@/components/learn/lesson-label";
import { effectiveRecord, effectiveStatus, type ProgressState } from "@/lib/progress";
import type { Achievement } from "./achievements";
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

interface AchievementListProps {
  items: readonly Achievement[];
}

/** "2026-12-08" → "2026.12.08" */
const dotDay = (day: string): string => day.replaceAll("-", ".");

/** 받은 배지와 아직 못 받은 배지(흐리게·조건 표시). */
export function AchievementList({ items }: AchievementListProps) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 md:gap-4">
      {items.map((a) => (
        <li
          key={a.id}
          className={`flex min-h-[88px] items-center gap-3.5 rounded-card px-[18px] py-4 ${
            a.earned ? "border border-border-default bg-bg-card" : "bg-bg-surface"
          }`}
        >
          <span
            className={`grid size-12 shrink-0 place-items-center rounded-full ${
              a.earned ? "bg-accent-weak text-accent" : "bg-border-default text-text-tertiary"
            }`}
          >
            {a.earned ? (
              <Award aria-hidden="true" strokeWidth={1.75} className="size-6" />
            ) : (
              <Lock aria-hidden="true" strokeWidth={1.75} className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className={`text-body-sm font-bold ${a.earned ? "text-text-primary" : "text-text-secondary"}`}>
              {a.title}
              {a.earned ? null : <span className="sr-only"> (아직 못 받음)</span>}
            </p>
            <p className="text-caption text-text-secondary">
              {a.description}
              {a.earned && a.earnedDay ? ` · ${dotDay(a.earnedDay)}` : ""}
              {!a.earned && a.progress && a.progress.value > 0 ? ` · 지금 ${a.progress.value}/${a.progress.goal}` : ""}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
