"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import {
  deriveCourseView,
  lessonHref,
  passedQuizCount,
  TAB_LABEL,
  type CourseProgressInput,
} from "./course-progress";

export interface ContinueBandProps {
  input: CourseProgressInput;
  /** 코스 이름 앞부분. 예: "초급" */
  levelLabel: string;
  /** 전체 코스 수(수료 배지 분모) */
  courseTotal: number;
  /** 손님이 처음 시작할 강의 주소 */
  startHref: string;
}

/**
 * 두 상태가 같은 최소 높이를 써서 하이드레이션 때 아래 내용이 밀리지 않는다.
 * 값은 진도 상태의 실제 높이(360·768·1024·1440 폭에서 잼)에 맞췄다. 손님 상태는 세로 가운데 정렬.
 */
const BAND =
  "mt-8 flex min-h-[23.25rem] flex-col justify-center rounded-card bg-bg-surface p-6 md:min-h-[22.5rem] md:p-8 lg:min-h-[20rem] xl:min-h-[17.25rem]";

function GuestBand({ startHref }: { startHref: string }) {
  return (
    <section aria-labelledby="start-title" className={BAND}>
      <div className="flex w-full flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="start-title" className="text-h3 font-bold text-text-primary">
            처음이세요? 초급 1강부터 시작하세요
          </h2>
          <p className="mt-2 text-body-sm text-text-secondary">AI를 이미 써 봤다면 3강부터</p>
        </div>
        <Button href={startHref} size="lg" className="w-full md:w-auto">
          초급 1강 시작하기
        </Button>
      </div>
    </section>
  );
}

export function ContinueBand({ input, levelLabel, courseTotal, startHref }: ContinueBandProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const resume = view.resume;
  const finished = view.complete || !resume;

  if (!hydrated || !view.hasProgress) {
    return <GuestBand startHref={startHref} />;
  }

  const stats = [
    { label: "통과한 퀴즈", value: `${passedQuizCount(state)}강` },
    { label: "수료 배지", value: `${Object.keys(state.badges).length} / ${courseTotal}` },
  ];
  const where =
    resume?.tab !== undefined ? `「${TAB_LABEL[resume.tab]}」 탭에서 멈췄어요.` : "이어서 들어 보세요.";
  const href =
    finished || !resume
      ? `/courses/${input.courseSlug}/complete`
      : lessonHref(input.courseSlug, resume.lesson, resume.tab);

  return (
    <section aria-labelledby="start-title" className={BAND}>
      <div className="grid w-full gap-6 md:grid-cols-[1fr_300px] md:gap-8">
        <div>
          <p className="text-label font-semibold text-accent">이어서 듣기</p>
          <h2 id="start-title" className="mt-2 text-h3 font-bold text-text-primary md:text-h2">
            {finished || !resume
              ? `${levelLabel} 코스를 모두 마쳤어요`
              : `${levelLabel} ${resume.lesson.order}강 · ${resume.lesson.title}`}
          </h2>
          <p className="mt-2 text-body-sm text-text-secondary">
            {finished ? "수료 배지를 확인해 보세요." : where}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <ProgressBar
              value={view.done}
              max={view.total}
              label={`${levelLabel} 코스 진행률`}
              className="max-w-xs flex-1"
            />
            <p className="text-caption text-text-secondary">
              {levelLabel} 코스 {view.done} / {view.total}강 완료
            </p>
          </div>
          <Button href={href} size="lg" className="mt-5 w-full md:w-auto">
            {finished ? "수료 확인하기" : "이어서 듣기"}
          </Button>
          <Link
            href="/me"
            className="mt-2 inline-flex min-h-11 items-center text-body-sm font-semibold text-accent underline md:hidden"
          >
            내 학습 기록 보기
          </Link>
        </div>
        {/* 모바일은 띠 높이를 줄이려고 기록 요약을 숨기고 위 링크만 둔다. */}
        <div className="hidden md:block md:border-l md:border-border-strong md:pl-8">
          <h3 className="text-body-sm font-semibold text-text-primary">내 학습 기록</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 md:block">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between md:border-b md:border-border-default md:py-2.5"
              >
                <dt className="text-body-sm text-text-secondary">{s.label}</dt>
                <dd className="text-body-sm font-semibold text-text-primary">{s.value}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/me"
            className="mt-3 inline-flex min-h-11 items-center text-body-sm font-semibold text-accent underline"
          >
            학습 기록 자세히 보기
          </Link>
        </div>
      </div>
    </section>
  );
}
