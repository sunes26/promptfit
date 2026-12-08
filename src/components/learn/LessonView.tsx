"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { MobileBottomBar } from "@/components/layout/MobileBottomBar";
import { Button } from "@/components/ui/Button";
import type { LessonKey, TabId } from "@/lib/progress";
import { OPEN_MORE_EVENT } from "./More";
import { LessonTabs, type LessonTab } from "./LessonTabs";
import { QuizPanel, type QuizPanelQuestion } from "./QuizPanel";
import { useLessonTracking } from "./useLessonTracking";

const CLASSIC_ORDER: readonly TabId[] = ["concept", "example", "practice", "quiz"];
/** 규격 v2: 오늘 할 일 / 해 보기 / 확인 3분 / 퀴즈 */
const V2_ORDER: readonly TabId[] = ["today", "practice", "check", "quiz"];
/** 옛 주소(#concept, #example)로 들어온 v2 강의는 오늘 할 일 탭을 열고 더 보기를 펼친다. */
const LEGACY_TO_V2: Partial<Record<TabId, TabId>> = { concept: "today", example: "today" };
const LABEL: Record<TabId, string> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
  today: "오늘 할 일",
  check: "확인 3분",
};

const V2_LABEL: Partial<Record<TabId, string>> = { practice: "해 보기" };

/**
 * 모바일 막대(MobileBottomBar의 @container 안)가 좁으면 짧은 글만 보인다. 막대 밖(PC 아래 줄)에는
 * 컨테이너가 없어 긴 글이 그대로 보인다. 읽는 이름은 aria-label이 긴 글로 고정한다.
 */
function NavText({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="@max-[28rem]:hidden">{long}</span>
      <span aria-hidden="true" className="hidden @max-[28rem]:inline">
        {short}
      </span>
    </>
  );
}

function isTabIn(order: readonly TabId[], value: string | null): value is TabId {
  return value !== null && (order as readonly string[]).includes(value);
}

export interface LessonViewProps {
  course: { id: string; slug: string; title: string };
  lesson: { id: string; slug: string; title: string; order: number; code?: string; track?: "core" | "optional" };
  /** 코스의 공개된 강의 id (강의 순서대로) */
  lessonIds: readonly string[];
  /** 수료 기준(코어) 강의와 옛 id. 있으면 lessonIds 대신 진도 계산에 쓴다(개편 전 기록 인정). */
  lessonRefs?: readonly LessonKey[];
  /** 코스 전체 강의 수(공개 전 강의 포함) */
  totalLessons: number;
  /** 본문 구획 규칙. 기본 classic(개념·예시·따라 하기·퀴즈), v2는 오늘 할 일·해 보기·확인 3분·퀴즈 */
  layout?: "classic" | "v2";
  panels: Readonly<Partial<Record<"concept" | "example" | "practice" | "today" | "check", ReactNode>>>;
  questions: readonly QuizPanelQuestion[];
  /** 다음 강 링크(마지막 탭의 "다음" 자리에 쓴다) */
  nextLesson?: { href: string; title: string; label?: string };
}

export function LessonView({
  course,
  lesson,
  lessonIds,
  lessonRefs,
  totalLessons,
  layout = "classic",
  panels,
  questions,
  nextLesson,
}: LessonViewProps) {
  const lessonId = lesson.id;
  const v2 = layout === "v2";
  const ORDER = v2 ? V2_ORDER : CLASSIC_ORDER;
  const [active, setActive] = useState<TabId>(ORDER[0]);
  // 주소의 탭을 읽기 전에는 기록하지 않는다(#quiz로 들어왔는데 개념 탭을 본 것으로 남지 않게).
  const [resolved, setResolved] = useState(false);
  const tracking = useLessonTracking(course.id, lesson, resolved ? active : null);

  // 공유한 주소(#example, ?tab=quiz)로 들어오면 해당 탭을 먼저 연다.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("tab") ?? window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      const mapped = v2 && isTabIn(CLASSIC_ORDER, raw) ? (LEGACY_TO_V2[raw] ?? raw) : raw;
      if (isTabIn(ORDER, mapped)) setActive(mapped);
      setResolved(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [v2, ORDER]);

  const change = useCallback(
    (id: string) => {
      if (!isTabIn(ORDER, id)) return;
      setActive(id);
      window.history.replaceState(null, "", `#${id}`);
    },
    [ORDER],
  );

  const goTo = useCallback(
    (id: TabId) => {
      change(id);
      document.getElementById(`${lessonId}-tabs`)?.scrollIntoView({ block: "start" });
    },
    [change, lessonId],
  );

  const labelOf = (id: TabId): string => (v2 ? V2_LABEL[id] : undefined) ?? LABEL[id];

  // 보고 있는 탭에는 체크를 달지 않는다. 퀴즈 탭은 통과해야 체크가 붙는다.
  const tabs: LessonTab[] = ORDER.map((id) => ({
    id,
    label: labelOf(id),
    detail: id === "quiz" ? `${questions.length}문항` : undefined,
    done: id === "quiz" ? tracking.quizPassed : id !== active && tracking.tabsSeen.includes(id),
  }));

  const index = ORDER.indexOf(active);
  const prev = index > 0 ? ORDER[index - 1] : undefined;
  const next = index < ORDER.length - 1 ? ORDER[index + 1] : undefined;

  const prevButton = prev ? (
    <Button
      variant="secondary"
      onClick={() => goTo(prev)}
      aria-label={`${labelOf(prev)} 탭으로`}
      leadingIcon={<ChevronLeft aria-hidden="true" size={18} />}
    >
      <NavText long={`${labelOf(prev)} 탭으로`} short={labelOf(prev)} />
    </Button>
  ) : null;
  const nextButton = next ? (
    <Button
      onClick={() => goTo(next)}
      aria-label={`다음 탭: ${labelOf(next)}`}
      trailingIcon={<ChevronRight aria-hidden="true" size={18} />}
    >
      <NavText long={`다음 탭: ${labelOf(next)}`} short="다음" />
    </Button>
  ) : nextLesson ? (
    <Button
      href={nextLesson.href}
      aria-label="다음 강으로"
      trailingIcon={<ChevronRight aria-hidden="true" size={18} />}
    >
      <NavText long="다음 강으로" short="다음 강" />
    </Button>
  ) : null;

  return (
    <div id={`${lessonId}-tabs`} className="scroll-mt-20 pb-24 md:pb-0">
      <LessonTabs
        idPrefix={lessonId}
        tabs={tabs}
        activeId={active}
        onChange={change}
        panels={{
          ...panels,
          quiz: (
            <QuizPanel
              lessonId={lessonId}
              questions={questions}
              grading={{
                courseId: course.id,
                courseSlug: course.slug,
                courseTitle: course.title,
                lesson,
                lessonIds,
                lessonRefs,
                totalLessons,
                next: nextLesson,
                onReviewConcept: () => {
                  if (v2) {
                    goTo("today");
                    window.dispatchEvent(new Event(OPEN_MORE_EVENT));
                  } else {
                    goTo("concept");
                  }
                },
              }}
            />
          ),
        }}
      />
      {active === "quiz" && nextLesson ? (
        <p className="mt-8 text-body-sm text-text-secondary">
          다음 강:{" "}
          <Link href={nextLesson.href} className="link inline-flex min-h-11 items-center">
            {nextLesson.title}
          </Link>
        </p>
      ) : null}
      <div className="mt-10 hidden items-center justify-between gap-3 border-t border-border-default pt-6 md:flex">
        <div>{prevButton}</div>
        <div>{nextButton}</div>
      </div>
      <MobileBottomBar prev={prevButton} next={nextButton} />
    </div>
  );
}
