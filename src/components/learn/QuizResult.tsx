import { Button } from "@/components/ui/Button";
import { QuizOption, QuizOptionGroup, type QuizOptionState } from "./QuizOption";
import { QuizOpenResult } from "./QuizOpenResult";
import type { QuizPanelQuestion } from "./QuizPanel";
import { isOpenResult, type QuizQuestionResult } from "./quizClient";
import { countResults } from "./quiz-rules";

export interface QuizResultProps {
  lessonId: string;
  questions: readonly QuizPanelQuestion[];
  answers: Readonly<Record<string, string>>;
  results: readonly QuizQuestionResult[];
  onRetryWrong: () => void;
  onReviewConcept: () => void;
  /** 이미 통과한 퀴즈를 처음부터 다시 풀 때 */
  onRestart?: () => void;
  /** 서술·수정형에서 이 화면에 쓰거나 고른 내 답(문항 id → 글). 저장하지 않는다. */
  mine?: Readonly<Record<string, string>>;
  /** 저장돼 있던 자가 점검 체크 수(문항 id → 개수) */
  savedSelfChecks?: Readonly<Record<string, number>>;
  /** 자가 점검 체크 수가 바뀔 때 */
  onSelfCheck?: (questionId: string, checked: number) => void;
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
  mine,
  savedSelfChecks,
  onSelfCheck,
}: QuizResultProps) {
  const byId = new Map(results.map((r) => [r.questionId, r]));
  const counts = countResults(results);
  const correctCount = counts.choiceCorrect;
  const allCorrect = counts.choiceTotal > 0 && correctCount === counts.choiceTotal;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        {questions.map((q, index) => {
          const r = byId.get(q.id);
          if (!r || isOpenResult(r)) return null;
          return (
            <section
              key={q.id}
              aria-labelledby={`${lessonId}-${q.id}-q`}
              className="flex flex-col gap-4 rounded-panel border border-border-default bg-bg-card p-5 shadow-card"
            >
              <div>
                <p className="text-[0.9375rem] font-bold text-accent-strong">
                  문제 {index + 1}
                  {q.type !== "open" && q.reviewOf ? " · 복습" : ""}
                </p>
                <h3
                  id={`${lessonId}-${q.id}-q`}
                  className="mt-1 text-body-sm font-semibold text-text-primary"
                >
                  {q.question}
                </h3>
              </div>
              <QuizOptionGroup label={q.question}>
                {(q.type === "open" ? [] : q.options).map((o) => (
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
                      ? "text-[0.9375rem] font-semibold text-text-primary"
                      : "text-[0.9375rem] font-semibold text-error-strong"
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

      {counts.openTotal > 0 ? (
        <div className="flex flex-col gap-4">
          {questions.map((q, index) => {
            const r = byId.get(q.id);
            if (!r || !isOpenResult(r)) return null;
            return (
              <QuizOpenResult
                key={q.id}
                lessonId={lessonId}
                index={index}
                question={q.question}
                result={r}
                mine={mine?.[q.id]}
                savedChecked={savedSelfChecks?.[q.id]}
                onSelfCheck={(n) => onSelfCheck?.(q.id, n)}
              />
            );
          })}
        </div>
      ) : null}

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
            {counts.openTotal > 0
              ? `객관식 ${counts.choiceTotal}문항 중 ${correctCount}문항 맞았어요 · 생각해 보기 ${counts.openTotal}개 확인했어요`
              : `${results.length}문항 중 ${correctCount}문항 맞았어요`}
          </p>
          {allCorrect ? null : <Button onClick={onRetryWrong}>틀린 문제 다시 풀기</Button>}
        </div>
      </div>

      <p className="text-[0.9375rem] text-text-secondary">
        진도는 이 브라우저에 저장돼요. 로그인하면 계정에도 저장돼 다른 기기에서 이어 볼 수 있어요.
      </p>
    </div>
  );
}
