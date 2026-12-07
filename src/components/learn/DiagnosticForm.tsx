"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { track } from "@/lib/analytics";
import { DIAGNOSTIC_MAX_TEXT, DIAGNOSTIC_UNSURE } from "@/lib/content/diagnostic.constants";
import type { DiagnosticResultData, PublicDiagnosticQuestion } from "@/lib/content/diagnostic.types";
import { prefsStore } from "@/lib/prefs";
import { DiagnosticResultView } from "./DiagnosticResultView";
import { requestDiagnosticResult } from "./diagnosticClient";
import {
  allDiagnosticAnswered,
  buildDiagnosticPayload,
  countDiagnosticAnswered,
  EMPTY_DIAGNOSTIC_DRAFT,
  type DiagnosticDraft,
  type DiagnosticDrafts,
} from "./diagnostic-rules";
import { QuizOption, QuizOptionGroup } from "./QuizOption";

export interface DiagnosticFormProps {
  questions: readonly PublicDiagnosticQuestion[];
}

type Phase = "answering" | "grading" | "done";

/** 결과로 prefs에 남길 값. 추천 강을 못 찾았으면 남기지 않는다. */
function saveResult(result: DiagnosticResultData, now: Date): void {
  if (!result.recommended) return;
  prefsStore.setDiagnostic({
    at: now.toISOString(),
    startLessonId: result.recommended.lessonId,
    mustSee: result.mustSee.map((l) => l.lessonId),
  });
}

/**
 * 레벨 진단 5문항. 정답과 추천 규칙은 서버(/api/diagnostic/result)에만 있고, 이 화면은 답을 모아 보내기만 한다.
 * 점수 판정 없이 "추천 시작 강"만 알려 준다. 쓴 글은 저장하지 않는다.
 */
export function DiagnosticForm({ questions }: DiagnosticFormProps) {
  const [drafts, setDrafts] = useState<DiagnosticDrafts>({});
  const [phase, setPhase] = useState<Phase>("answering");
  const [result, setResult] = useState<DiagnosticResultData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const answeredCount = countDiagnosticAnswered(questions, drafts);
  const ready = allDiagnosticAnswered(questions, drafts);

  function update(id: string, next: DiagnosticDraft) {
    if (!started.current) {
      started.current = true;
      track("diag_start");
    }
    setDrafts((prev) => ({ ...prev, [id]: next }));
  }

  async function submit() {
    if (!ready || phase === "grading") return;
    setPhase("grading");
    setError(null);
    const res = await requestDiagnosticResult(buildDiagnosticPayload(questions, drafts));
    if (!res.ok) {
      setError(res.message);
      setPhase("answering");
      return;
    }
    saveResult(res.data, new Date());
    track("diag_result", {
      start_lesson: res.data.recommended?.lessonId ?? "none",
      correct: res.data.correctCount,
      safety_wrong: res.data.wrongSafety,
    });
    setResult(res.data);
    setPhase("done");
  }

  function restart() {
    started.current = false;
    setDrafts({});
    setResult(null);
    setError(null);
    setPhase("answering");
  }

  if (phase === "done" && result) {
    return <DiagnosticResultView result={result} questions={questions} onRestart={restart} />;
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <ol className="flex flex-col gap-6">
        {questions.map((q, index) => (
          <li key={q.id} className="rounded-card border border-border-default bg-bg-card p-5 md:p-6">
            <p className="text-label font-bold text-teal-strong">
              {index + 1} / {questions.length}
            </p>
            <h2 id={`${q.id}-q`} className="mt-1.5 text-body font-bold text-text-primary">
              {q.question}
            </h2>
            <div className="mt-4">
              {q.type === "open" ? (
                <OpenAnswer question={q} draft={drafts[q.id] ?? EMPTY_DIAGNOSTIC_DRAFT} onChange={(d) => update(q.id, d)} />
              ) : (
                <QuizOptionGroup label={q.question}>
                  {[...q.options, { id: DIAGNOSTIC_UNSURE, text: "잘 모르겠어요" }].map((o) => (
                    <QuizOption
                      key={o.id}
                      label={o.text}
                      state={drafts[q.id]?.picked === o.id ? "selected" : "default"}
                      onSelect={() => update(q.id, { ...(drafts[q.id] ?? EMPTY_DIAGNOSTIC_DRAFT), picked: o.id })}
                    />
                  ))}
                </QuizOptionGroup>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-3">
        <p aria-live="polite" className="text-body-sm text-text-secondary">
          {ready ? "모두 답했어요. 결과를 확인해 보세요." : `${questions.length}문항 중 ${answeredCount}문항에 답했어요. 모르면 "잘 모르겠어요"를 골라도 돼요.`}
        </p>
        {error ? (
          <p role="alert" className="text-body-sm font-semibold text-error-strong">
            {error}
          </p>
        ) : null}
        <div>
          <Button type="submit" size="lg" disabled={!ready || phase === "grading"}>
            {phase === "grading" ? "결과를 만드는 중이에요" : "추천 시작 강 보기"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function OpenAnswer({
  question,
  draft,
  onChange,
}: {
  question: Extract<PublicDiagnosticQuestion, { type: "open" }>;
  draft: DiagnosticDraft;
  onChange: (next: DiagnosticDraft) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Textarea
        label="내 답"
        rows={4}
        maxLength={DIAGNOSTIC_MAX_TEXT}
        value={draft.text}
        disabled={draft.unsure}
        placeholder={question.placeholder}
        hint="말로 해도 돼요. 키보드의 마이크 버튼을 누르고 말하면 글자로 바뀌어요. 이름·연락처 같은 개인정보는 적지 마세요. 쓴 글은 결과를 만들 때만 쓰고 저장하지 않아요."
        onChange={(e) => onChange({ ...draft, text: e.target.value, unsure: false })}
      />
      <QuizOptionGroup label="잘 모르겠으면 이쪽을 골라요">
        <QuizOption
          label="잘 모르겠어요"
          state={draft.unsure ? "selected" : "default"}
          onSelect={() => onChange({ ...draft, text: "", unsure: !draft.unsure })}
        />
      </QuizOptionGroup>
    </div>
  );
}
