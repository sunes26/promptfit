"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { NoAdsZone } from "@/components/ui/AdSlot";
import { QuizOption, QuizOptionGroup } from "./QuizOption";

export interface QuizPanelQuestion {
  id: string;
  question: string;
  options: readonly { id: string; text: string }[];
}

export interface QuizPanelProps {
  lessonId: string;
  questions: readonly QuizPanelQuestion[];
  /** 채점 요청. 주어지면 "채점하기" 버튼이 나타난다(P4). 문항 id → 고른 보기 id. */
  onGrade?: (answers: Readonly<Record<string, string>>) => void;
}

export function QuizPanel({ lessonId, questions, onGrade }: QuizPanelProps) {
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const answered = questions.every((q) => answers[q.id] !== undefined);

  return (
    <NoAdsZone>
      <form
        data-lesson-id={lessonId}
        onSubmit={(event) => {
          event.preventDefault();
          if (answered) onGrade?.(answers);
        }}
        className="flex flex-col gap-8"
      >
        {questions.map((q, index) => (
          <section key={q.id} aria-labelledby={`${lessonId}-${q.id}-q`}>
            <h3 id={`${lessonId}-${q.id}-q`} className="mb-3 text-body font-semibold text-text-primary">
              <span className="text-accent">Q{index + 1}.</span> {q.question}
            </h3>
            <QuizOptionGroup label={q.question}>
              {q.options.map((o) => (
                <QuizOption
                  key={o.id}
                  label={o.text}
                  state={answers[q.id] === o.id ? "selected" : "default"}
                  onSelect={() => setAnswers((prev) => ({ ...prev, [q.id]: o.id }))}
                />
              ))}
            </QuizOptionGroup>
          </section>
        ))}
        {onGrade ? (
          <div>
            <Button type="submit" size="lg" disabled={!answered}>
              채점하기
            </Button>
          </div>
        ) : null}
      </form>
    </NoAdsZone>
  );
}
