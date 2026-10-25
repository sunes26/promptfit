"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { progressStore } from "@/lib/progress/store";
import type { LessonProgress, ProgressState } from "@/lib/progress/types";
import { BadgeCard } from "./BadgeCard";
import {
  deriveCourseView,
  formatDotDate,
  formatShortDate,
  lessonHref,
  spanText,
  type CourseProgressInput,
} from "./course-progress";
import { WaitlistButton } from "./WaitlistButton";

export interface NextCourseInfo {
  id: string;
  slug: string;
  title: string;
  summary: string;
  open: boolean;
}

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
    <section aria-labelledby="complete-title" className="max-w-prose">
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
        className="mt-5"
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

export function CourseCompleteView({ input, outline, next }: CourseCompleteViewProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const earned = view.complete;

  useEffect(() => {
    if (hydrated && earned) progressStore.awardBadge(input.courseId);
  }, [hydrated, earned, input.courseId]);

  // 하이드레이션 전에는 빈 진도로 계산한 "아직 수료 전" 화면을 그린다. 진도가 있어도 같은 틀이라
  // 숫자만 바뀌고 높이는 그대로다(수료한 사람만 한 번 바뀐다).
  if (!hydrated || !earned) return <NotYet input={input} view={view} />;

  const sum = summarize(state, input, outline);
  const quizRight = Math.min(sum.quizRight, sum.quizTotal);
  const rows = [
    { label: "완료한 강의", value: `${view.done} / ${view.total}강` },
    { label: "통과한 퀴즈", value: `${quizRight} / ${sum.quizTotal}문항` },
    { label: "걸린 기간", value: sum.span },
  ];

  return (
    <div className="grid gap-10 md:grid-cols-[360px_1fr] md:gap-14">
      <section aria-labelledby="complete-title">
        <BadgeCard title={`${input.courseTitle} 수료`} earnedOn={sum.earnedOn} />
        <h1 id="complete-title" className="mt-6 text-h2 font-bold text-text-primary md:text-h1">
          {input.courseTitle} 수료
        </h1>
        <p className="mt-3 text-body text-text-secondary">
          {view.total}강을 모두 마치고 퀴즈 {sum.quizTotal}문항을 통과했어요. 배지는 이 브라우저에 저장돼요.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/me" size="lg">
            내 학습 기록 보기
          </Button>
        </div>
      </section>

      <section aria-labelledby="summary-title">
        <h2 id="summary-title" className="text-h3 font-bold text-text-primary">
          학습 요약
        </h2>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {rows.map((row) => (
            <div key={row.label} className="rounded-card bg-bg-surface p-4">
              <dt className="text-caption text-text-secondary">{row.label}</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">{row.value}</dd>
            </div>
          ))}
        </dl>
        <table className="mt-6 w-full border-collapse text-left text-body-sm">
          <caption className="sr-only">강의별 퀴즈 점수와 완료일</caption>
          <thead>
            <tr className="border-b border-border-default text-caption text-text-secondary">
              <th scope="col" className="w-12 py-2 font-normal">
                강
              </th>
              <th scope="col" className="py-2 font-normal">
                제목
              </th>
              <th scope="col" className="w-16 py-2 font-normal">
                퀴즈
              </th>
              <th scope="col" className="w-20 py-2 font-normal">
                완료일
              </th>
            </tr>
          </thead>
          <tbody>
            {outline.map((o) => {
              const lesson = input.lessons.find((l) => l.order === o.order);
              const rec = lesson ? state.lessons[lesson.id] : undefined;
              return (
                <tr key={o.order} className="border-b border-border-default">
                  <th scope="row" className="py-3 font-semibold text-text-primary">
                    {o.order}
                  </th>
                  <td className="py-3 text-text-primary">
                    {lesson ? (
                      <Link href={lessonHref(input.courseSlug, lesson)} className="hover:underline">
                        {o.title}
                      </Link>
                    ) : (
                      o.title
                    )}
                  </td>
                  <td className="py-3 text-text-secondary">
                    {Math.min(rec?.lastQuiz?.correctIds.length ?? 0, o.quizCount)}/{o.quizCount}
                  </td>
                  <td className="py-3 text-text-secondary">
                    {rec?.completedAt ? formatShortDate(rec.completedAt) : "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="todo-title" className="rounded-card bg-accent-weak p-6 md:col-span-2 md:p-8">
        <h2 id="todo-title" className="text-h3 font-bold text-text-primary">
          다음에 할 일
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            {next ? (
              <>
                <p className="text-body font-semibold text-text-primary">
                  {next.title}
                  {next.open ? "" : " · 준비 중"}
                </p>
                <p className="mt-1 text-body-sm text-text-secondary">{next.summary}</p>
              </>
            ) : (
              <p className="text-body-sm text-text-secondary">
                배운 대로 가이드와 템플릿으로 오늘 일 하나를 AI에게 맡겨 보세요.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            {next && next.open ? (
              <Button href={`/courses/${next.slug}`} size="lg">
                {next.title} 시작하기
              </Button>
            ) : null}
            {next && !next.open ? <WaitlistButton courseId={next.id} variant="primary" size="lg" /> : null}
            <div className="flex flex-wrap gap-3">
              <Button href="/guides" variant="secondary">
                AI 도구 가이드 보기
              </Button>
              <Button href="/prompts" variant="secondary">
                프롬프트 템플릿 보기
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
