"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { MobileBottomBar } from "@/components/layout/MobileBottomBar";
import { Button } from "@/components/ui/Button";
import type { TabId } from "@/lib/progress";
import { LessonTabs, type LessonTab } from "./LessonTabs";
import { QuizPanel, type QuizPanelQuestion } from "./QuizPanel";
import { useLessonTracking } from "./useLessonTracking";

const ORDER: readonly TabId[] = ["concept", "example", "practice", "quiz"];
const LABEL: Record<TabId, string> = {
  concept: "개념",
  example: "예시",
  practice: "따라 하기",
  quiz: "확인 퀴즈",
};

function isTabId(value: string | null): value is TabId {
  return value !== null && (ORDER as readonly string[]).includes(value);
}

export interface LessonViewProps {
  course: { id: string; slug: string; title: string };
  lesson: { id: string; slug: string; title: string; order: number };
  /** 코스의 공개된 강의 id (강의 순서대로) */
  lessonIds: readonly string[];
  /** 코스 전체 강의 수(공개 전 강의 포함) */
  totalLessons: number;
  panels: Readonly<Record<"concept" | "example" | "practice", ReactNode>>;
  questions: readonly QuizPanelQuestion[];
  /** 다음 강 링크(마지막 탭의 "다음" 자리에 쓴다) */
  nextLesson?: { href: string; title: string };
}

export function LessonView({
  course,
  lesson,
  lessonIds,
  totalLessons,
  panels,
  questions,
  nextLesson,
}: LessonViewProps) {
  const lessonId = lesson.id;
  const [active, setActive] = useState<TabId>("concept");
  // 주소의 탭을 읽기 전에는 기록하지 않는다(#quiz로 들어왔는데 개념 탭을 본 것으로 남지 않게).
  const [resolved, setResolved] = useState(false);
  const tracking = useLessonTracking(course.id, lesson, resolved ? active : null);

  // 공유한 주소(#example, ?tab=quiz)로 들어오면 해당 탭을 먼저 연다.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("tab") ?? window.location.hash.slice(1);
    const frame = requestAnimationFrame(() => {
      if (isTabId(raw)) setActive(raw);
      setResolved(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const change = useCallback((id: string) => {
    if (!isTabId(id)) return;
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
  }, []);

  const goTo = useCallback(
    (id: TabId) => {
      change(id);
      document.getElementById(`${lessonId}-tabs`)?.scrollIntoView({ block: "start" });
    },
    [change, lessonId],
  );

  // 보고 있는 탭에는 체크를 달지 않는다. 퀴즈 탭은 통과해야 체크가 붙는다.
  const tabs: LessonTab[] = ORDER.map((id) => ({
    id,
    label: LABEL[id],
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
      leadingIcon={<ChevronLeft aria-hidden="true" size={18} />}
    >
      {`${LABEL[prev]} 탭으로`}
    </Button>
  ) : null;
  const nextButton = next ? (
    <Button onClick={() => goTo(next)} trailingIcon={<ChevronRight aria-hidden="true" size={18} />}>
      {`다음 탭: ${LABEL[next]}`}
    </Button>
  ) : nextLesson ? (
    <Button href={nextLesson.href} trailingIcon={<ChevronRight aria-hidden="true" size={18} />}>
      다음 강으로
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
          concept: panels.concept,
          example: panels.example,
          practice: panels.practice,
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
                totalLessons,
                next: nextLesson,
                onReviewConcept: () => goTo("concept"),
              }}
            />
          ),
        }}
      />
      {active === "quiz" && nextLesson ? (
        <p className="mt-8 text-body-sm text-text-secondary">
          다음 강:{" "}
          <Link href={nextLesson.href} className="link">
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
