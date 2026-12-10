"use client";

import Image from "next/image";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { effectiveRecord } from "@/lib/progress/selectors";
import { progressStore } from "@/lib/progress/store";
import type { LessonProgress, ProgressState } from "@/lib/progress/types";
import { IMAGES } from "@/lib/images";
import { CompleteLessonTable, type CompleteOutlineItem } from "./CompleteLessonTable";
import { CompleteRecommend, type NextCourseInfo } from "./CompleteRecommend";
import { objectParticle } from "./course-visual";
import { deriveCourseView, formatDotDate, lessonHref, spanText, type CourseProgressInput } from "./course-progress";
import { lessonLabel } from "./lesson-label";
import { WaitlistButton } from "./WaitlistButton";

export type { NextCourseInfo } from "./CompleteRecommend";
export type { CompleteOutlineItem } from "./CompleteLessonTable";

export interface CourseCompleteViewProps {
  input: CourseProgressInput;
  outline: readonly CompleteOutlineItem[];
  next?: NextCourseInfo;
}

function sortedDates(values: readonly (string | undefined)[]): string[] {
  return values.filter((v): v is string => Boolean(v)).sort();
}

interface Summary {
  earnedOn: string;
  span: string;
  quizRight: number;
  quizTotal: number;
}

function summarize(
  state: ProgressState,
  input: CourseProgressInput,
  outline: readonly CompleteOutlineItem[],
): Summary {
  const records: (LessonProgress | undefined)[] = input.lessons
    .filter((l) => l.track !== "optional")
    .map((l) => effectiveRecord(state, l));
  const done = sortedDates(records.map((r) => r?.completedAt));
  const finishedAt = done[done.length - 1];
  const all = sortedDates(records.flatMap((r) => [r?.lastQuiz?.at, r?.quizPassedAt, r?.completedAt]));
  const earnedAt = state.badges[input.courseId]?.earnedAt ?? finishedAt;
  return {
    earnedOn: earnedAt ? formatDotDate(earnedAt) : "",
    span: spanText(all[0], finishedAt),
    quizRight: records.reduce((sum, r) => sum + (r?.lastQuiz?.correctIds.length ?? 0), 0),
    quizTotal: outline.reduce((sum, o) => sum + o.quizCount, 0),
  };
}

function NotYet({ input, view }: { input: CourseProgressInput; view: ReturnType<typeof deriveCourseView> }) {
  const firstLesson = input.lessons.find((l) => l.track !== "optional") ?? input.lessons[0];
  const resume = view.resume ?? (firstLesson ? { lesson: firstLesson } : undefined);
  const startLabel = firstLesson ? lessonLabel(firstLesson) : "첫 강";
  return (
    <section aria-labelledby="complete-title" className="mx-auto flex max-w-[560px] flex-col items-center text-center">
      <h1 id="complete-title" className="text-h2 font-bold text-text-primary md:text-h1">
        아직 수료 전이에요
      </h1>
      <p className="mt-3 text-body text-text-secondary">
        {input.total}강 중 {view.done}강을 마쳤어요. 남은 강의를 끝까지 들으면 수료 배지가 생겨요.
      </p>
      <ProgressBar
        value={view.done}
        max={view.total}
        label={`${input.courseTitle} 진행률`}
        className="mt-6 w-full"
      />
      <p className="mt-2 text-caption text-text-secondary">
        {input.courseTitle} {view.done} / {view.total}강 완료
      </p>
      {resume ? (
        <Button
          href={lessonHref(input.courseSlug, resume.lesson, "tab" in resume ? resume.tab : undefined)}
          size="lg"
          className="mt-6"
        >
          {view.hasProgress ? "이어서 듣기" : `${startLabel} 시작하기`}
        </Button>
      ) : null}
    </section>
  );
}

function percent(right: number, total: number): string {
  return total > 0 ? `${Math.round((right / total) * 100)}%` : "-";
}

interface Stat {
  label: string;
  value: string;
  /** 값 아래 작은 설명(예: "통과한 퀴즈 8/10문항") */
  note?: string;
}

function CompleteStats({ stats }: { stats: readonly Stat[] }) {
  return (
    <dl className="mt-8 grid w-full grid-cols-3 gap-3 md:gap-4">
      {stats.map((row) => (
        <div key={row.label} className="rounded-panel border border-border-default bg-bg-card px-3 py-5 shadow-card md:py-6">
          <dt className="text-caption text-text-secondary">{row.label}</dt>
          <dd className="mt-1 text-h4 font-bold text-text-primary md:text-h3">{row.value}</dd>
          {row.note ? <dd className="mt-1 text-label text-text-secondary md:text-caption">{row.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

/** 다음 코스가 열려 있으면 바로 가기, 준비 중이면 공개 알림 신청(이전 화면과 같은 동작). */
function CompleteActions({ next }: { next?: NextCourseInfo }) {
  return (
    <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
      {next && next.open ? (
        <Button href={`/courses/${next.slug}`} size="lg">
          다음 코스 보기
        </Button>
      ) : null}
      {next && !next.open ? (
        <WaitlistButton courseId={next.slug} variant="primary" size="lg" className="w-full sm:w-auto" />
      ) : null}
      <Button href="/me" size="lg" variant={next ? "secondary" : "primary"}>
        내 학습 보기
      </Button>
    </div>
  );
}

export function CourseCompleteView({ input, outline, next }: CourseCompleteViewProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const earned = view.complete;

  useEffect(() => {
    if (hydrated && earned) progressStore.awardBadge(input.courseId);
  }, [hydrated, earned, input.courseId]);

  // 하이드레이션 전에는 빈 진도로 계산한 "아직 수료 전" 화면을 그린다(수료한 사람만 한 번 바뀐다).
  if (!hydrated || !earned) return <NotYet input={input} view={view} />;

  const sum = summarize(state, input, outline);
  const quizRight = Math.min(sum.quizRight, sum.quizTotal);
  const stats: Stat[] = [
    { label: "완료한 강의", value: `${view.done}개` },
    {
      label: "퀴즈 정답률",
      value: percent(quizRight, sum.quizTotal),
      note: `통과한 퀴즈 ${quizRight}/${sum.quizTotal}문항`,
    },
    { label: "걸린 기간", value: sum.span },
  ];

  return (
    <>
      <section aria-labelledby="complete-title" className="mx-auto flex max-w-[720px] flex-col items-center text-center">
        <div className="relative size-[180px] overflow-hidden rounded-image md:size-[240px]">
          <Image src={IMAGES.trophy.src} alt="" fill sizes="(min-width: 768px) 240px, 180px" loading="eager" className="object-cover" />
        </div>
        <p className="mt-6 text-caption font-bold text-accent-strong md:mt-8">코스 수료</p>
        <h1 id="complete-title" className="mt-2 text-h2 font-bold text-text-primary md:text-h1">
          {`${input.courseTitle}${objectParticle(input.courseTitle)} 마쳤어요!`}
        </h1>
        <p className="mt-3 text-body text-text-secondary">
          {view.total}강을 모두 마치고 퀴즈를 통과했어요. 수료 배지는 내 학습에서 볼 수 있어요
          {sum.earnedOn ? ` (${sum.earnedOn})` : ""}.
        </p>
        <CompleteStats stats={stats} />
        <CompleteActions next={next} />
      </section>
      <CompleteLessonTable input={input} outline={outline} state={state} />
      <CompleteRecommend next={next} />
    </>
  );
}
