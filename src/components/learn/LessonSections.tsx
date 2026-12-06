import type { MDXComponents } from "mdx/types";
import type { ReactNode } from "react";

export type LessonSectionId = "concept" | "example" | "practice";

const HEADING: Record<LessonSectionId, string> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
};

function section(id: LessonSectionId) {
  return function Section({ children }: { children?: ReactNode }) {
    return (
      <section aria-labelledby={`lesson-section-${id}`} className="mt-12 scroll-mt-24 first:mt-0">
        <h2
          id={`lesson-section-${id}`}
          className="mb-6 border-b border-border-default pb-3 text-h3 font-bold text-text-primary"
        >
          {HEADING[id]}
        </h2>
        {children}
      </section>
    );
  };
}

/** 한 페이지 보기(기본 MDX 매핑)에서 쓰는 구획. */
export const Concept = section("concept");
export const Example = section("example");
export const Practice = section("practice");

function Passthrough({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
function Hidden() {
  return null;
}

/** 탭 패널 하나에 해당 구획만 남기는 MDX 컴포넌트 덮어쓰기. */
export function panelComponents(show: LessonSectionId): MDXComponents {
  return {
    Concept: show === "concept" ? Passthrough : Hidden,
    Example: show === "example" ? Passthrough : Hidden,
    Practice: show === "practice" ? Passthrough : Hidden,
  };
}
