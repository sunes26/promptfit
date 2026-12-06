import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ProgressState, TabId } from "@/lib/progress";
import { IMAGES } from "@/lib/images";
import { latestResume, progressOf, resumeHref } from "./stats";
import type { MeCourse } from "./types";

const TAB_LABEL: Record<TabId, string> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
};

/** 배너·자리 표시가 같은 높이를 써서 하이드레이션 때 아래가 밀리지 않게 한다. */
export const BANNER_MIN_H = "min-h-[13.5rem]";

const WHITE_BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-button bg-bg-card px-6 text-body-sm font-bold text-accent-strong transition-colors hover:bg-accent-weak";

interface BannerFrameProps {
  pill: string;
  title: string;
  text: string;
  meta?: string;
  action: ReactNode;
}

function BannerFrame({ pill, title, text, meta, action }: BannerFrameProps) {
  const image = IMAGES.bannerStairs;
  return (
    <div className={`relative isolate flex ${BANNER_MIN_H} items-center overflow-hidden rounded-[20px] bg-accent px-[22px] py-6 md:rounded-[24px] md:px-10 md:py-8`}>
      <Image
        src={image.src}
        alt=""
        fill
        sizes="(min-width: 1440px) 1296px, 100vw"
        className="-z-20 object-cover object-right"
      />
      {/* 글자 쪽은 파랑으로 덮어 흰 글자 대비를 지킨다 */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-accent via-accent/80 to-transparent md:via-accent/60" />
      <div className="flex max-w-[34rem] flex-col items-start gap-2.5 md:gap-3">
        <span className="rounded-full bg-bg-card px-3 py-1.5 text-label font-black leading-none text-accent-strong">
          {pill}
        </span>
        <p className="text-h3 font-bold text-text-inverse md:text-h2">{title}</p>
        <p className="text-body-sm text-text-inverse/90 md:text-body">{text}</p>
        {meta ? <p className="text-caption text-text-inverse/90">{meta}</p> : null}
        <div className="mt-1">{action}</div>
      </div>
    </div>
  );
}

export interface ResumeBannerProps {
  courses: readonly MeCourse[];
  state: ProgressState;
}

export function ResumeBanner({ courses, state }: ResumeBannerProps) {
  const item = latestResume(state, courses);
  if (!item) {
    return (
      <BannerFrame
        pill="이어서 하기"
        title="아직 듣던 강의가 없어요"
        text="강의를 시작하면 어디까지 봤는지 여기에 남아요."
        action={
          <Link href="/courses" className={WHITE_BUTTON}>
            코스 보러 가기
          </Link>
        }
      />
    );
  }
  const { course, pos } = item;
  const p = progressOf(state, course);
  return (
    <BannerFrame
      pill="이어서 하기"
      title={`${course.title} · ${pos.order}강`}
      text={pos.lessonTitle}
      meta={`${p.done}/${p.total} 완료 · 마지막으로 본 곳은 ${TAB_LABEL[pos.tab]}`}
      action={
        <Link href={resumeHref(course, pos)} className={WHITE_BUTTON}>
          {pos.order}강 이어서 듣기
        </Link>
      }
    />
  );
}
