import type { MDXComponents } from "mdx/types";
import type { ReactNode } from "react";
import { CheckRecord } from "./CheckRecord";
import { More } from "./More";
import { Stuck } from "./Stuck";

/** 규격 v2 구획: 오늘 할 일 → 해 보기 → 확인 3분 (+ 더 보기, 막힐 때). 퀴즈는 프런트매터로 따로 그린다. */
export type LessonSectionV2Id = "today" | "practice" | "check";

const HEADING: Record<LessonSectionV2Id, string> = {
  today: "오늘 할 일",
  practice: "해 보기",
  check: "확인 3분",
};

function section(id: LessonSectionV2Id, after?: () => ReactNode) {
  return function SectionV2({ children }: { children?: ReactNode }) {
    return (
      <section aria-labelledby={`lesson-section-${id}`} className="mt-12 scroll-mt-24 first:mt-0">
        <h2
          id={`lesson-section-${id}`}
          className="mb-6 border-b border-border-default pb-3 text-h3 font-bold text-text-primary"
        >
          {HEADING[id]}
        </h2>
        {children}
        {after?.()}
      </section>
    );
  };
}

export const Today = section("today");
export const PracticeV2 = section("practice");
/** 본문(확인할 것 1개 설명) 아래에 3줄 체크 기록이 자동으로 붙는다. */
export const Check = section("check", () => <CheckRecord />);

/** 한 페이지 보기에서 v2 본문을 그릴 때의 덮어쓰기: 해 보기 제목과 처음부터 펼친 더 보기. */
export function v2PageComponents(): MDXComponents {
  return {
    Practice: PracticeV2,
    More: (props: { children?: ReactNode }) => <More {...props} defaultOpen />,
  };
}

function Passthrough({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
function Hidden() {
  return null;
}
/** 탭 안의 확인 3분: 제목은 탭 이름이 대신하고, 3줄 체크 기록만 붙인다. */
function CheckBody({ children }: { children?: ReactNode }) {
  return (
    <>
      {children}
      <CheckRecord />
    </>
  );
}

/**
 * 탭 패널 하나에 해당 구획만 남기는 v2 덮어쓰기(제목은 탭 이름이 대신한다).
 * 오늘 할 일 = Today + More, 해 보기 = Practice + Stuck, 확인 3분 = Check.
 */
export function panelComponentsV2(show: LessonSectionV2Id): MDXComponents {
  return {
    Today: show === "today" ? Passthrough : Hidden,
    More: show === "today" ? More : Hidden,
    Practice: show === "practice" ? Passthrough : Hidden,
    Stuck: show === "practice" ? Stuck : Hidden,
    Check: show === "check" ? CheckBody : Hidden,
  };
}
