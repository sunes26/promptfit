"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { IMAGES } from "@/lib/images";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { lessonLabel } from "./lesson-label";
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
  /** 손님 배너의 짧은 설명. 예: "초급 코스 · 강의 10개 · 강의당 10분 안팎" */
  meta?: string;
}

/** 추천 배너(시안 31:43). 이미지는 md 이상에서만 깔고, 모바일은 파랑 면만 쓴다. 두 상태가 같은 최소 높이다. */
function Banner({ pill, children }: { pill: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby="start-title"
      data-surface="dark"
      className="relative mt-2 flex min-h-[19rem] items-center overflow-hidden rounded-[28px] bg-accent px-6 py-9 md:px-14 md:py-11"
    >
      {/* 데스크톱 첫 화면의 LCP 그림이라 eager + 높은 우선순위로 받는다. 모바일에서는 숨겨진다. */}
      <Image
        src={IMAGES.bannerStairs.src}
        alt=""
        fill
        loading="eager"
        fetchPriority="high"
        sizes="(min-width: 1440px) 1296px, 100vw"
        className="hidden object-cover object-right md:block"
      />
      <div className="relative flex max-w-[560px] flex-col items-start gap-3.5 text-text-inverse">
        <span className="rounded-full bg-bg-card px-3 py-1.5 text-label font-black leading-none text-accent-strong">
          {pill}
        </span>
        {children}
      </div>
    </section>
  );
}

function GuestBand({ startHref, meta }: { startHref: string; meta?: string }) {
  return (
    <Banner pill="추천">
      <h2 id="start-title" className="text-h2 font-bold">
        {"처음이라면 "}
        <br />
        여기서 시작해요
      </h2>
      {meta ? <p className="text-body-sm">{meta}</p> : null}
      <Button href={startHref} variant="white">
        코스 시작
      </Button>
    </Banner>
  );
}

interface ResumeStatsProps {
  levelLabel: string;
  done: number;
  total: number;
  passedQuizzes: number;
  badges: number;
  courseTotal: number;
}

/** 진행 막대 + 통과한 퀴즈·수료 배지 수 */
function ResumeStats({ levelLabel, done, total, passedQuizzes, badges, courseTotal }: ResumeStatsProps) {
  return (
    <>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
        <ProgressBar
          value={done}
          max={total}
          label={`${levelLabel} 코스 진행률`}
          tone="inverse"
          className="max-w-xs flex-1"
        />
        <p className="text-caption">
          {levelLabel} 코스 {done} / {total}강 완료
        </p>
      </div>
      <dl className="flex flex-wrap gap-x-4 text-caption">
        <div className="flex gap-1.5">
          <dt>통과한 퀴즈</dt>
          <dd className="font-bold">{`${passedQuizzes}강`}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt>수료 배지</dt>
          <dd className="font-bold">{`${badges} / ${courseTotal}`}</dd>
        </div>
      </dl>
    </>
  );
}

function ResumeActions({ href, finished }: { href: string; finished: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Button href={href} variant="white">
        {finished ? "수료 확인하기" : "이어서 듣기"}
      </Button>
      <Link
        href="/me"
        className="inline-flex min-h-11 items-center text-body-sm font-bold underline underline-offset-4"
      >
        학습 기록 자세히 보기
      </Link>
    </div>
  );
}

export function ContinueBand({ input, levelLabel, courseTotal, startHref, meta }: ContinueBandProps) {
  const hydrated = useHydrated();
  const state = useProgress();
  const view = useMemo(() => deriveCourseView(state, input), [state, input]);
  const resume = view.resume;

  if (!hydrated || !view.hasProgress) {
    return <GuestBand startHref={startHref} meta={meta} />;
  }

  const finished = view.complete || !resume;
  const where =
    resume?.tab !== undefined ? `「${TAB_LABEL[resume.tab]}」 탭에서 멈췄어요.` : "이어서 들어 보세요.";
  const href =
    finished || !resume
      ? `/courses/${input.courseSlug}/complete`
      : lessonHref(input.courseSlug, resume.lesson, resume.tab);

  return (
    <Banner pill="이어서 듣기">
      <h2 id="start-title" className="text-h3 font-bold md:text-h2">
        {finished || !resume
          ? `${levelLabel} 코스를 모두 마쳤어요`
          : `${levelLabel} ${lessonLabel(resume.lesson)} · ${resume.lesson.title}`}
      </h2>
      <p className="text-body-sm">{finished ? "수료 배지를 확인해 보세요." : where}</p>
      <ResumeStats
        levelLabel={levelLabel}
        done={view.done}
        total={view.total}
        passedQuizzes={passedQuizCount(state)}
        badges={Object.keys(state.badges).length}
        courseTotal={courseTotal}
      />
      <ResumeActions href={href} finished={finished} />
    </Banner>
  );
}
