"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type {
  DiagnosticItemFeedback,
  DiagnosticLessonLink,
  DiagnosticResultData,
  PublicDiagnosticQuestion,
} from "@/lib/content/diagnostic.types";

export interface DiagnosticResultViewProps {
  result: DiagnosticResultData;
  questions: readonly PublicDiagnosticQuestion[];
  onRestart: () => void;
}

const lessonHref = (l: DiagnosticLessonLink): string => `/courses/${l.courseSlug}/${l.lessonSlug}`;

function optionText(question: PublicDiagnosticQuestion | undefined, id: string): string {
  return question?.type === "choice" ? (question.options.find((o) => o.id === id)?.text ?? "") : "";
}

function ItemDetail({
  index,
  item,
  question,
}: {
  index: number;
  item: DiagnosticItemFeedback;
  question: PublicDiagnosticQuestion | undefined;
}) {
  return (
    <details className="rounded-control border border-border-default bg-bg-card px-4 py-3">
      <summary className="cursor-pointer text-body-sm font-semibold text-text-primary">
        {index + 1}번 {item.correct ? "잘 짚으셨어요" : "다시 짚어 봐요"}
        {item.safety ? <span className="ml-2 text-caption font-medium text-text-secondary">안전 문항</span> : null}
      </summary>
      <div className="mt-3 flex flex-col gap-3 text-body-sm text-text-secondary">
        {question ? <p className="font-medium text-text-primary">{question.question}</p> : null}
        {item.type === "choice" ? (
          <p>
            <span className="font-semibold text-text-primary">알맞은 답: </span>
            {optionText(question, item.correctOptionId)}
          </p>
        ) : (
          <>
            <ul className="flex flex-col gap-1">
              {item.checks.map((c) => (
                <li key={c.label}>
                  <span className={c.hit ? "font-semibold text-teal-strong" : "font-semibold text-text-primary"}>
                    {c.hit ? "들어 있어요" : "빠졌어요"}
                  </span>{" "}
                  {c.label}
                </li>
              ))}
            </ul>
            <div>
              <p className="font-semibold text-text-primary">이렇게 써도 좋아요</p>
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
                {item.modelAnswers.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          </>
        )}
        <p>{item.explanation}</p>
      </div>
    </details>
  );
}

/** 진단 결과. 점수 대신 "추천 시작 강"을 크게 보여 주고, 안전 문항을 헷갈렸으면 꼭 볼 강을 따로 알린다. */
export function DiagnosticResultView({ result, questions, onRestart }: DiagnosticResultViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const byId = new Map(questions.map((q) => [q.id, q]));

  return (
    <section aria-labelledby="diagnostic-result-title" className="flex flex-col gap-6">
      <div className="rounded-card border border-accent-border bg-accent-weak p-6">
        <h2 id="diagnostic-result-title" ref={headingRef} tabIndex={-1} className="text-h3 font-bold text-text-primary outline-none">
          {result.headline}
        </h2>
        <p className="mt-2 text-body text-text-secondary">
          이 추천은 참고용이에요. 어느 강이든 바로 들어가서 들을 수 있어요.
        </p>
        {result.recommended ? (
          <div className="mt-4">
            <Button href={lessonHref(result.recommended)} size="lg">
              {result.recommended.label} 바로 가기
            </Button>
          </div>
        ) : (
          <div className="mt-4">
            <Button href="/courses" size="lg">
              코스 목록 보기
            </Button>
          </div>
        )}
      </div>

      <div
        role={result.wrongSafety ? "note" : undefined}
        className={result.wrongSafety ? "rounded-card border border-border-strong bg-bg-card p-6" : "px-1"}
      >
        <p className="text-body font-semibold text-text-primary">{result.message}</p>
        {result.mustSee.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {result.mustSee.map((l) => (
              <li key={l.lessonId}>
                <Link
                  href={lessonHref(l)}
                  className="inline-flex min-h-11 items-center text-body-sm font-semibold text-accent-strong underline underline-offset-4"
                >
                  {l.label} {l.title}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-body font-bold text-text-primary">문항별로 다시 보기</h3>
        {result.items.map((item, i) => (
          <ItemDetail key={item.questionId} index={i} item={item} question={byId.get(item.questionId)} />
        ))}
      </div>

      <div>
        <Button type="button" variant="secondary" onClick={onRestart}>
          다시 해 보기
        </Button>
      </div>
    </section>
  );
}
