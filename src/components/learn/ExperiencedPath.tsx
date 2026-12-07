"use client";

import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { useProgress } from "@/lib/progress/hooks";
import type { LessonRef } from "@/lib/progress/types";
import { lessonHref } from "./course-progress";
import { lessonLabel } from "./lesson-label";
import { deriveExperiencedView } from "./safety-gate";

/** 서버가 찾아 넘기는 도착 강의. 못 찾았으면 lesson 없이 표시 글만 온다 */
export interface ExperiencedDestination {
  lesson?: LessonRef;
  fallbackLabel: string;
}

export interface ExperiencedPathProps {
  courseSlug: string;
  courseTitle: string;
  /** 안전 카드(원고에서 자동으로 모은 것), 순서대로 */
  cards: readonly LessonRef[];
  /** 아직 원고가 없는 안전 카드 수(자리표시용) */
  missingCards: number;
  start: ExperiencedDestination;
  shortcuts: readonly ExperiencedDestination[];
}

const destLabel = (d: ExperiencedDestination): string => (d.lesson ? lessonLabel(d.lesson) : d.fallbackLabel);

function CardRow({ lesson, done, index, courseSlug }: { lesson: LessonRef; done: boolean; index: number; courseSlug: string }) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-border-default bg-bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-warning-weak text-body font-black text-warning-strong"
        >
          {index + 1}
        </span>
        <div>
          <p className="m-0 text-caption font-bold text-text-secondary">안전 카드 · 약 3분</p>
          <p className="m-0 mt-1 text-body-lg font-bold text-text-primary">{lesson.title}</p>
          {done ? (
            <p className="m-0 mt-1 inline-flex items-center gap-1 text-body-sm font-bold text-teal-strong">
              <Check aria-hidden="true" size={16} />
              마쳤어요
            </p>
          ) : null}
        </div>
      </div>
      <Button href={lessonHref(courseSlug, lesson)} variant={done ? "secondary" : "primary"} size="lg" className="w-full sm:w-auto">
        {done ? "다시 보기" : "카드 보기"}
      </Button>
    </li>
  );
}

/**
 * "이미 써 봤어요" 본문. 안전 카드를 먼저 크게 보여 주고, 다 마치면 6강부터 시작하는 버튼이 열린다.
 * 소프트 게이트라 9강·13강 바로가기와 강의 주소 자체는 막지 않는다(결정 6).
 */
export function ExperiencedPath({ courseSlug, courseTitle, cards, missingCards, start, shortcuts }: ExperiencedPathProps) {
  const state = useProgress();
  const view = useMemo(() => deriveExperiencedView(state, cards), [state, cards]);
  const hasCards = cards.length > 0;
  const locked = !view.startEnabled;
  const startHref = start.lesson ? lessonHref(courseSlug, start.lesson) : `/courses/${courseSlug}`;
  const startText = start.lesson ? `${destLabel(start)}부터 시작` : `${courseTitle} 보기`;

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="exp-cards-title">
        <h2 id="exp-cards-title" className="flex items-center gap-2 text-h3 font-bold text-text-primary">
          <ShieldCheck aria-hidden="true" size={26} className="text-warning-strong" />
          먼저 3분 카드 2장
        </h2>
        <p className="mt-2 text-body text-text-secondary">
          AI에 넣으면 안 되는 것, 수상한 문자·전화 대처는 써 본 분에게도 가장 중요해요. 이 두 장은 건너뛰지 않고 먼저 봐 주세요.
        </p>
        {hasCards ? (
          <ol className="m-0 mt-5 flex list-none flex-col gap-3 p-0">
            {view.cards.map((row, i) => (
              <CardRow key={row.lesson.id} lesson={row.lesson} done={row.done} index={i} courseSlug={courseSlug} />
            ))}
            {Array.from({ length: missingCards }, (_, i) => (
              <li
                key={`missing-${i}`}
                data-card-pending
                className="rounded-card border border-dashed border-border-strong px-5 py-5 text-body-sm text-text-secondary"
              >
                안전 카드 {cards.length + i + 1}장째는 준비 중이에요.
              </li>
            ))}
          </ol>
        ) : (
          <p
            data-cards-empty
            className="mt-5 rounded-card border border-dashed border-border-strong px-5 py-5 text-body-sm text-text-secondary"
          >
            안전 카드를 준비하고 있어요. 열리면 이 자리에 가장 먼저 보여 드릴게요.
          </p>
        )}
      </section>

      <section aria-labelledby="exp-start-title">
        <h2 id="exp-start-title" className="text-h3 font-bold text-text-primary">
          그다음, 여기서 시작해요
        </h2>
        <div className="mt-4 flex flex-col items-start gap-3">
          {locked ? (
            <Button size="lg" disabled aria-describedby="exp-lock-hint" className="w-full sm:w-auto">
              {startText}
            </Button>
          ) : (
            <Button href={startHref} size="lg" className="w-full sm:w-auto">
              {startText}
            </Button>
          )}
          {locked ? (
            <p id="exp-lock-hint" className="m-0 text-body-sm text-text-secondary">
              안전 카드 {view.pendingCount}장을 마치면 열려요.
            </p>
          ) : null}
        </div>

        {shortcuts.some((s) => s.lesson) ? (
          <div className="mt-6">
            <p className="m-0 text-body-sm font-bold text-text-primary">바로 가기</p>
            <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0">
              {shortcuts.map((s) =>
                s.lesson ? (
                  <li key={s.lesson.id}>
                    <Link href={lessonHref(courseSlug, s.lesson)} className="link inline-flex min-h-11 items-center">
                      {destLabel(s)} · {s.lesson.title}
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  );
}
