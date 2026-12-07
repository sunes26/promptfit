"use client";

import { useId, useState } from "react";
import type { OpenGradeResult } from "./quizClient";

export interface QuizOpenResultProps {
  lessonId: string;
  index: number;
  question: string;
  result: OpenGradeResult;
  /** 이 화면에서 쓰거나 고른 내 답(없을 수 있다) */
  mine?: string;
  /** 지난번에 체크했던 요소 수(저장돼 있으면) */
  savedChecked?: number;
  onSelfCheck: (checked: number) => void;
}

/** 서술·수정형 결과: 모범답안 2개 이상 + "내 답에 들어 있나요?" 자가 점검. 점수에는 들어가지 않는다. */
export function QuizOpenResult({ lessonId, index, question, result, mine, savedChecked, onSelfCheck }: QuizOpenResultProps) {
  const uid = useId();
  const [checked, setChecked] = useState<ReadonlySet<number>>(new Set());
  const count = checked.size;

  function toggle(i: number) {
    const next = new Set(checked);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setChecked(next);
    onSelfCheck(next.size);
  }

  return (
    <section
      aria-labelledby={`${lessonId}-${result.questionId}-q`}
      className="flex flex-col gap-4 rounded-panel border border-border-default bg-bg-card p-5 shadow-card"
    >
      <div>
        <p className="text-label font-bold text-accent-strong">{`문제 ${index + 1} · 생각해 보기`}</p>
        <h3 id={`${lessonId}-${result.questionId}-q`} className="mt-1 text-body-sm font-semibold text-text-primary">
          {question}
        </h3>
      </div>
      {mine ? (
        <div>
          <p className="text-label font-semibold text-text-secondary">내가 쓴 답</p>
          <p className="mt-1 whitespace-pre-wrap text-body-sm text-text-primary">{mine}</p>
        </div>
      ) : null}
      <div>
        <p className="text-label font-semibold text-text-primary">모범답안 (이렇게 써도 좋아요)</p>
        <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-text-primary">
          {result.modelAnswers.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </div>
      <fieldset className="border-t border-border-default pt-3">
        <legend className="text-label font-semibold text-text-primary">내 답에 들어 있나요? (스스로 확인)</legend>
        <div className="mt-2 flex flex-col gap-1">
          {result.checks.map((c, i) => (
            <label key={i} className="flex min-h-11 cursor-pointer items-center gap-3 text-body-sm text-text-primary">
              <input
                type="checkbox"
                checked={checked.has(i)}
                onChange={() => toggle(i)}
                className="size-5 shrink-0 accent-accent"
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
        <p id={`${uid}-count`} aria-live="polite" className="mt-1 text-caption text-text-secondary">
          {count > 0
            ? `${result.checks.length}개 중 ${count}개 들어 있어요. 점수에는 들어가지 않아요.`
            : savedChecked
              ? `지난번에는 ${result.checks.length}개 중 ${savedChecked}개를 확인했어요. 점수에는 들어가지 않아요.`
              : "체크한 개수는 점수에 영향 없어요. 나에게 보여 주는 거울이에요."}
        </p>
      </fieldset>
      {result.explanation ? <p className="text-body-sm text-text-primary">{result.explanation}</p> : null}
    </section>
  );
}
