"use client";

import Image from "next/image";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { progressStore } from "@/lib/progress/store";
import type { LessonProgress, ProgressState } from "@/lib/progress/types";
import { IMAGES } from "@/lib/images";
import { CompleteRecommend, type NextCourseInfo } from "./CompleteRecommend";
import { objectParticle } from "./course-visual";
import { deriveCourseView, formatDotDate, lessonHref, spanText, type CourseProgressInput } from "./course-progress";

export type { NextCourseInfo } from "./CompleteRecommend";

export interface CompleteOutlineItem {
  order: number;
  title: string;
  quizCount: number;
}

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
  const records: (LessonProgress | undefined)[] = input.lessons.map((l) => state.lessons[l.id]);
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
  const resume = view.resume ?? (input.lessons[0] ? { lesson: input.lessons[0] } : undefined);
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
          {view.hasProgress ? "이어서 듣기" : "1강 시작하기"}
        </Button>
      ) : null}
    </section>
  );
}

function percent(right: number, total: number): string {
  return total > 0 ? `${Math.round((right / total) * 100)}%` : "-";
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
  const stats = [
    { label: "완료한 강의", value: `${view.done}개` },
    { label: "퀴즈 정답률", value: percent(quizRight, sum.quizTotal) },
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
          {view.total}강을 모두 마치고 퀴즈를 통과했어요. 수료 배지는 이 브라우저에 저장돼요
          {sum.earnedOn ? ` (${sum.earnedOn})` : ""}.
        </p>
        <dl className="mt-8 grid w-full grid-cols-3 gap-3 md:gap-4">
          {stats.map((row) => (
            <div key={row.label} className="rounded-panel border border-border-default bg-bg-card px-3 py-5 shadow-card md:py-6">
              <dt className="text-caption text-text-secondary">{row.label}</dt>
              <dd className="mt-1 text-h4 font-bold text-text-primary md:text-h3">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:flex-row">
          {next ? (
            <Button href={`/courses/${next.slug}`} size="lg">
              다음 코스 보기
            </Button>
          ) : null}
          <Button href="/me" size="lg" variant={next ? "secondary" : "primary"}>
            내 학습 보기
          </Button>
        </div>
      </section>
      <CompleteRecommend next={next} />
    </>
  );
}
