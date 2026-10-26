"use client";

import Link from "next/link";
import { Award } from "lucide-react";
import type { ReactNode } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  courseProgress,
  lessonStatus,
  useHydrated,
  useProgress,
  type LastPosition,
  type ProgressState,
  type TabId,
} from "@/lib/progress";
import { BookmarkList } from "./BookmarkList";
import { formatDate } from "./format";
import { ResetProgress } from "./ResetProgress";
import type { MeCourse } from "./types";

const TAB_LABEL: Record<TabId, string> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
};

const BOX = "rounded-card border border-border-default bg-bg-card";
const PRIMARY_LINK =
  "inline-flex min-h-11 items-center justify-center rounded-control bg-accent px-5 text-body-sm font-semibold text-text-inverse hover:bg-accent-strong";

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section aria-label={title} className="mt-10">
      <h2 className="text-h4 font-semibold text-text-primary">
        {title}
        {count !== undefined ? <span className="ml-2 text-text-secondary">{count}</span> : null}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** 하이드레이션 전 자리 표시. 실제 빈 상태 박스와 같은 최소 높이를 가진다. */
function Placeholder({ label, minH = "min-h-36" }: { label: string; minH?: string }) {
  return (
    <div
      role="status"
      aria-label={`${label} 불러오는 중`}
      className={`${minH} animate-pulse rounded-card bg-bg-surface`}
    />
  );
}

/** 이어서 듣기 카드는 모바일에서 세로로 쌓여 더 높다. 자리 표시·빈 상태·카드가 같은 높이를 쓴다. */
const RESUME_MIN_H = "min-h-[13.5rem] md:min-h-40";

interface EmptyBoxProps {
  title: string;
  text: string;
  action?: ReactNode;
  minH?: string;
}

function EmptyBox({ title, text, action, minH = "min-h-36" }: EmptyBoxProps) {
  return (
    <div className={`flex ${minH} flex-col items-start justify-center gap-2 rounded-card border border-border-default bg-bg-surface px-5 py-6`}>
      <p className="text-body-sm font-semibold text-text-primary">{title}</p>
      <p className="text-caption text-text-secondary">{text}</p>
      {action}
    </div>
  );
}

function resumeHref(course: MeCourse, pos: LastPosition): string {
  const base = `/courses/${course.slug}/${pos.lessonSlug}`;
  return pos.tab === "concept" ? base : `${base}?tab=${pos.tab}`;
}

/** 코스 화면과 같은 기준: 전체 강의 수(공개 전 포함)를 모두 끝내야 수료. */
function progressOf(state: ProgressState, course: MeCourse): { done: number; total: number; complete: boolean } {
  const p = courseProgress(state, course.id, course.lessons.map((l) => l.id));
  const total = Math.max(course.total, p.total);
  return { done: p.done, total, complete: total > 0 && p.done >= total };
}

function ResumeSection({ courses, state }: { courses: readonly MeCourse[]; state: ProgressState }) {
  const items = courses.flatMap((course) => {
    const pos = state.lastPosition[course.id];
    return pos ? [{ course, pos }] : [];
  });
  if (items.length === 0) {
    return (
      <EmptyBox
        title="아직 듣던 강의가 없어요"
        text="강의를 시작하면 어디까지 봤는지 여기에 남아요."
        minH={RESUME_MIN_H}
        action={
          <Link
            href="/courses"
            className="inline-flex min-h-11 items-center text-body-sm font-semibold text-accent underline"
          >
            코스 보러 가기
          </Link>
        }
      />
    );
  }
  return (
    <ul className={`flex ${RESUME_MIN_H} flex-col gap-3`}>
      {items.map(({ course, pos }) => {
        const p = progressOf(state, course);
        return (
          <li key={course.id} className="rounded-card border border-accent bg-bg-card p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold text-accent">이어서 듣기 · {course.title}</p>
                <p className="mt-1 text-body font-semibold text-text-primary">
                  {pos.order}강 · {pos.lessonTitle}
                </p>
                <p className="mt-1 text-caption text-text-secondary">
                  {p.done}/{p.total} 완료 · 마지막으로 본 곳은 {TAB_LABEL[pos.tab]}
                </p>
              </div>
              <Link href={resumeHref(course, pos)} className={PRIMARY_LINK}>
                {pos.order}강 이어서 듣기
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ProgressSection({ courses, state }: { courses: readonly MeCourse[]; state: ProgressState }) {
  return (
    <ul className={`${BOX} divide-y divide-border-default`}>
      {courses.map((course) => {
        const p = progressOf(state, course);
        const total = p.total;
        return (
          <li key={course.id} className="flex min-h-[84px] flex-col justify-center gap-2 px-5 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-body-sm font-semibold text-text-primary">{course.title}</span>
              <span className="text-caption text-text-secondary">
                {course.open ? `${p.done}/${total}강${p.complete ? " · 수료" : ""}` : "준비 중"}
              </span>
            </div>
            <ProgressBar
              value={course.open ? p.done : 0}
              max={Math.max(total, 1)}
              label={`${course.title} 진도`}
            />
          </li>
        );
      })}
    </ul>
  );
}

function CompletedSection({ courses, state }: { courses: readonly MeCourse[]; state: ProgressState }) {
  const done = courses
    .flatMap((course) =>
      course.lessons
        .filter((l) => lessonStatus(state, l.id) === "done")
        .map((lesson) => ({ course, lesson, at: state.lessons[lesson.id]?.completedAt ?? "" })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));
  if (done.length === 0) {
    return <EmptyBox title="완료한 강의가 아직 없어요" text="퀴즈를 통과하고 강의를 마치면 여기에 쌓여요." />;
  }
  return (
    <ul className={`${BOX} divide-y divide-border-default`}>
      {done.map(({ course, lesson, at }) => (
        <li key={lesson.id}>
          <Link
            href={`/courses/${course.slug}/${lesson.slug}`}
            className="flex min-h-14 items-center justify-between gap-3 px-5 py-2 hover:bg-bg-surface"
          >
            <span className="min-w-0 text-body-sm text-text-primary">
              {lesson.order}강 · {lesson.title}
            </span>
            <span className="shrink-0 text-caption text-text-secondary">{formatDate(at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function BadgeSection({ courses, state }: { courses: readonly MeCourse[]; state: ProgressState }) {
  const earned = courses.flatMap((course) => {
    const badge = state.badges[course.id];
    return badge ? [{ course, at: badge.earnedAt }] : [];
  });
  if (earned.length === 0) {
    return <EmptyBox title="아직 받은 배지가 없어요" text="코스의 모든 강의를 마치면 수료 배지를 받아요." />;
  }
  return (
    <ul className={`${BOX} divide-y divide-border-default`}>
      {earned.map(({ course, at }) => (
        <li key={course.id} className="flex min-h-[72px] items-center gap-3 px-5 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-weak text-accent">
            <Award aria-hidden="true" strokeWidth={1.75} className="size-5" />
          </span>
          <div>
            <p className="text-body-sm font-semibold text-text-primary">{course.title} 수료</p>
            <p className="text-caption text-text-secondary">{formatDate(at)} 받음</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export interface LearningRecordProps {
  courses: readonly MeCourse[];
}

export function LearningRecord({ courses }: LearningRecordProps) {
  const state = useProgress();
  const hydrated = useHydrated();
  const bookmarks = [...state.bookmarks].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div>
      <Section title="이어서 듣기">
        {hydrated ? <ResumeSection courses={courses} state={state} /> : <Placeholder label="이어서 듣기" minH={RESUME_MIN_H} />}
      </Section>
      <Section title="코스별 진도">
        <ProgressSection courses={courses} state={state} />
      </Section>
      <Section title="완료한 강의">
        {hydrated ? <CompletedSection courses={courses} state={state} /> : <Placeholder label="완료한 강의" />}
      </Section>
      <Section title="받은 배지">
        {hydrated ? <BadgeSection courses={courses} state={state} /> : <Placeholder label="받은 배지" />}
      </Section>
      <Section title="북마크" count={hydrated ? bookmarks.length : undefined}>
        {hydrated ? <BookmarkList items={bookmarks} /> : <Placeholder label="북마크" />}
      </Section>
      <section aria-label="기록 지우기" className="mt-12 border-t border-border-default pt-6">
        <ResetProgress />
      </section>
    </div>
  );
}
