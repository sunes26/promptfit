import { Button } from "@/components/ui/Button";
import { QuizOption, QuizOptionGroup, type QuizOptionState } from "./QuizOption";
import type { QuizPanelQuestion } from "./QuizPanel";
import type { QuizQuestionResult } from "./quizClient";

export interface QuizResultProps {
  lessonId: string;
  questions: readonly QuizPanelQuestion[];
  answers: Readonly<Record<string, string>>;
  results: readonly QuizQuestionResult[];
  onRetryWrong: () => void;
  onReviewConcept: () => void;
  /** 이미 통과한 퀴즈를 처음부터 다시 풀 때 */
  onRestart?: () => void;
}

function optionState(optionId: string, picked: string | undefined, correctId: string): QuizOptionState {
  if (optionId === correctId) return "correct";
  if (optionId === picked) return "wrong";
  return "default";
}

export function QuizResult({
  lessonId,
  questions,
  answers,
  results,
  onRetryWrong,
  onReviewConcept,
  onRestart,
}: QuizResultProps) {
  const byId = new Map(results.map((r) => [r.questionId, r]));
  const correctCount = results.filter((r) => r.correct).length;
  const allCorrect = results.length > 0 && correctCount === results.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        {questions.map((q, index) => {
          const r = byId.get(q.id);
          if (!r) return null;
          return (
            <section
              key={q.id}
              aria-labelledby={`${lessonId}-${q.id}-q`}
              className="flex flex-col gap-4 rounded-panel border border-border-default bg-bg-card p-5 shadow-card"
            >
              <div>
                <p className="text-label font-bold text-accent-strong">문제 {index + 1}</p>
                <h3
                  id={`${lessonId}-${q.id}-q`}
                  className="mt-1 text-body-sm font-semibold text-text-primary"
                >
                  {q.question}
                </h3>
              </div>
              <QuizOptionGroup label={q.question}>
                {q.options.map((o) => (
                  <QuizOption
                    key={o.id}
                    label={o.text}
                    state={optionState(o.id, answers[q.id], r.correctOptionId)}
                    checked={o.id === answers[q.id]}
                    disabled
                  />
                ))}
              </QuizOptionGroup>
              <div className="border-t border-border-default pt-3">
                <p
                  className={
                    r.correct
                      ? "text-label font-semibold text-text-primary"
                      : "text-label font-semibold text-error-strong"
                  }
                >
                  {r.correct ? "해설" : "왜 틀렸나요"}
                </p>
                <p className="mt-1 text-body-sm text-text-primary">{r.explanation}</p>
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex flex-col gap-4 border-t border-border-default pt-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={onReviewConcept}>
            개념 다시 보기
          </Button>
          {onRestart ? (
            <Button variant="secondary" onClick={onRestart}>
              다시 풀어 보기
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-4 md:justify-end">
          <p role="status" aria-live="polite" className="text-body-sm text-text-secondary">
            {`${results.length}문항 중 ${correctCount}문항 맞았어요`}
          </p>
          {allCorrect ? null : <Button onClick={onRetryWrong}>틀린 문제 다시 풀기</Button>}
        </div>
      </div>

      <p className="text-caption text-text-secondary">
        진도는 이 브라우저에 저장돼요. 로그인 기능이 열리면 다른 기기에서도 이어 볼 수 있어요.
      </p>
    </div>
  );
}
