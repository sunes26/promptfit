"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { QuizOption, QuizOptionGroup } from "./QuizOption";
import type { OpenDraft } from "./quiz-rules";

const MAX_TEXT = 500;

export interface QuizOpenInputProps {
  question: { question: string; choices: readonly { id: string; text: string }[] };
  draft: OpenDraft;
  onChange: (next: OpenDraft) => void;
}

/** 서술·수정형 답 칸. 글은 이 화면 안에서만 쓰고 저장하지 않는다. 말로만 답해도 확인할 수 있다. */
export function QuizOpenInput({ question, draft, onChange }: QuizOpenInputProps) {
  const uid = useId();
  const hintId = `${uid}-hint`;

  return (
    <div className="flex flex-col gap-4">
      <p id={hintId} className="text-body-sm text-text-secondary">
        말로 해도 돼요. 키보드의 마이크 버튼을 누르고 말하면 글자로 바뀌어요. 쓰지 않고 말이나 머릿속으로만 답해도 괜찮아요.
      </p>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-text`} className="text-[0.9375rem] font-semibold text-text-primary">
          내 답 (적지 않아도 돼요. 저장하지 않아요)
        </label>
        <textarea
          id={`${uid}-text`}
          value={draft.text}
          maxLength={MAX_TEXT}
          rows={4}
          aria-describedby={hintId}
          onChange={(e) => onChange({ ...draft, text: e.target.value, confirmed: false })}
          className="min-h-24 w-full rounded-control border border-border-input bg-bg-card px-3.5 py-2.5 text-body-sm text-text-primary placeholder:text-text-placeholder"
        />
      </div>
      {question.choices.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-[0.9375rem] font-semibold text-text-primary">보기에서 골라도 돼요</p>
          <QuizOptionGroup label={`${question.question} 보기`}>
            {question.choices.map((c) => (
              <QuizOption
                key={c.id}
                label={c.text}
                state={draft.choiceId === c.id ? "selected" : "default"}
                onSelect={() => onChange({ ...draft, choiceId: c.id, confirmed: false })}
              />
            ))}
          </QuizOptionGroup>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={draft.confirmed ? "secondary" : "primary"}
          onClick={() => onChange({ ...draft, confirmed: !draft.confirmed })}
        >
          {draft.confirmed ? "다시 고치기" : "내 답 확인하기"}
        </Button>
        {draft.confirmed ? (
          <p role="status" className="text-body-sm font-semibold text-teal-strong">
            확인했어요. 아래 채점 버튼을 누르면 모범답안을 볼 수 있어요.
          </p>
        ) : (
          <p className="text-[0.9375rem] text-text-secondary">답을 정했으면 눌러 주세요. 말로만 답했어도 돼요.</p>
        )}
      </div>
    </div>
  );
}
