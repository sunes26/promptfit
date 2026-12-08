"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { NoAdsZone } from "@/components/ui/AdSlot";
import { track } from "@/lib/analytics";
import { OPEN_SHOWN, type PublicChoiceQuestion, type PublicOpenQuestion } from "@/lib/content/quiz-types";
import {
  courseProgress,
  lessonStatus,
  progressStore,
  useHydrated,
  useProgress,
  type LessonKey,
} from "@/lib/progress";
import { lessonLabel, withSubjectParticle } from "./lesson-label";
import { LessonCompleteModal, type LessonCompleteModalProps } from "./LessonCompleteModal";
import { QuizOption, QuizOptionGroup } from "./QuizOption";
import { QuizOpenInput } from "./QuizOpenInput";
import { QuizResult } from "./QuizResult";
import { quizSubmitEvents } from "./quiz-analytics";
import { isOpenResult, requestGrade, type QuizGradeData } from "./quizClient";
import {
  allAnswered,
  buildPayload,
  countResults,
  EMPTY_DRAFT,
  type OpenDraft,
  type OpenDrafts,
  isAnswered,
} from "./quiz-rules";

/** 화면에 넘기는 문항. 객관식은 규격 v1처럼 type 없이도 쓸 수 있다. */
export type QuizPanelQuestion =
  | (Omit<PublicChoiceQuestion, "type" | "options"> & {
      type?: "choice";
      options: readonly { id: string; text: string }[];
    })
  | (Omit<PublicOpenQuestion, "choices"> & { choices: readonly { id: string; text: string }[] });

const MIRROR_NOTE = "틀려도 점수에 영향 없어요. 나에게 보여 주는 거울이에요.";

/** 채점·진도 저장에 필요한 강의 정보. 없으면 보기만 고르는 읽기용 퀴즈가 된다. */
export interface QuizGradingContext {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  lesson: { id: string; slug: string; title: string; order: number; code?: string; track?: "core" | "optional" };
  /** 코스의 공개된 강의 id (강의 순서대로) */
  lessonIds: readonly string[];
  /** 수료 기준(코어) 강의와 옛 id. 있으면 lessonIds 대신 진도 계산에 쓴다(개편 전 기록 인정). */
  lessonRefs?: readonly LessonKey[];
  /** 코스 전체 강의 수(공개 전 강의 포함). 이만큼 끝내야 수료다. */
  totalLessons: number;
  next?: { href: string; title: string; label?: string };
  onReviewConcept: () => void;
}

export interface QuizPanelProps {
  lessonId: string;
  questions: readonly QuizPanelQuestion[];
  grading?: QuizGradingContext;
  /**
   * "틀려도 점수에 영향 없어요" 안내를 퀴즈 머리에 고정할지. 생략하면 서술·수정형이나
   * 복습 문항이 있는 퀴즈(규격 v2)에서만 보여 준다. 규격 v1 퀴즈는 그대로다.
   */
  mirrorNote?: boolean;
}

type Answers = Readonly<Record<string, string>>;
type Draft = OpenDraft;
type Phase = "answering" | "grading" | "graded";
type CompleteData = Pick<LessonCompleteModalProps, "score" | "progress" | "reflection">;

export function QuizPanel({ lessonId, questions, grading, mirrorNote }: QuizPanelProps) {
  const [answers, setAnswers] = useState<Answers>({});
  const [drafts, setDrafts] = useState<OpenDrafts>({});
  const selfCheckTracked = useRef(new Set<string>());
  const [phase, setPhase] = useState<Phase>("answering");
  const [grade, setGrade] = useState<QuizGradeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complete, setComplete] = useState<CompleteData | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [restored, setRestored] = useState(false);
  const restoreTried = useRef(false);
  const completeTracked = useRef(false);

  const hydrated = useHydrated();
  const progress = useProgress();
  const answered = allAnswered(questions, answers, drafts);
  const remaining = questions.filter((q) => !isAnswered(q, answers, drafts)).length;
  const openIds = questions.flatMap((q) => (q.type === "open" ? [q.id] : []));
  const hasOpen = openIds.length > 0;
  const submitHintId = `${lessonId}-submit-hint`;
  const showMirror = mirrorNote ?? (hasOpen || questions.some((q) => q.type !== "open" && Boolean(q.reviewOf)));

  // 이미 통과한 퀴즈는 저장된 답으로 채점 화면을 다시 보여 준다(결과는 서버에서 다시 받는다).
  useEffect(() => {
    if (!grading || !hydrated || restoreTried.current) return;
    const entry = progress.lessons[grading.lesson.id];
    if (lessonStatus(progress, grading.lesson.id) !== "done" || !entry?.lastQuiz) return;
    restoreTried.current = true;
    const saved = entry.lastQuiz.answers;
    void requestGrade(grading.lesson.id, saved).then((res) => {
      if (!res.ok) return;
      setAnswers(saved);
      setDrafts(
        Object.fromEntries(
          openIds.filter((id) => saved[id] === OPEN_SHOWN).map((id) => [id, { ...EMPTY_DRAFT, confirmed: true }]),
        ),
      );
      setGrade(res.data);
      setPhase("graded");
      setRestored(true);
    });
  }, [grading, hydrated, progress, openIds]);

  const pass = useCallback((ctx: QuizGradingContext, data: QuizGradeData, given: Answers) => {
    restoreTried.current = true;
    const before = lessonStatus(progressStore.getSnapshot(), ctx.lesson.id);
    progressStore.recordQuiz(ctx.courseId, ctx.lesson.id, {
      answers: { ...given },
      // 서술·수정형은 확인했으면 맞힌 것으로 센다(코스 수료 화면의 "퀴즈 n/m"이 같은 기준을 쓴다).
      correctIds: data.results.filter((r) => (isOpenResult(r) ? r.shown : r.correct)).map((r) => r.questionId),
      allCorrect: true,
    });
    progressStore.completeLesson(ctx.courseId, ctx.lesson.id);
    if (before !== "done" && !completeTracked.current) {
      completeTracked.current = true;
      track("lesson_complete", { lesson_id: ctx.lesson.id });
    }
    const cp = courseProgress(progressStore.getSnapshot(), ctx.courseId, [...(ctx.lessonRefs ?? ctx.lessonIds)]);
    // 수료 기준은 코스 전체 강의 수다(코스 화면·수료 화면과 같은 기준).
    const total = Math.max(ctx.totalLessons, cp.total);
    const courseDone = cp.done >= total;
    if (courseDone) progressStore.awardBadge(ctx.courseId);
    const counts = countResults(data.results);
    setComplete({
      score: { correct: counts.choiceCorrect, total: counts.choiceTotal },
      reflection: counts.openTotal,
      progress: { done: cp.done, total, complete: courseDone },
    });
    setModalOpen(true);
  }, []);

  async function submit() {
    if (!grading || !answered || phase === "grading") return;
    setPhase("grading");
    setError(null);
    const payload = buildPayload(questions, answers, drafts);
    const res = await requestGrade(grading.lesson.id, payload);
    if (!res.ok) {
      setError(res.message);
      setPhase("answering");
      return;
    }
    for (const params of quizSubmitEvents(grading.lesson.id, res.data.results)) track("quiz_submit", params);
    setGrade(res.data);
    setPhase("graded");
    setRestored(false);
    if (res.data.allCorrect) {
      pass(grading, res.data, payload);
    } else if (!progressStore.getSnapshot().lessons[grading.lesson.id]?.quizPassedAt) {
      // 아직 통과 전이면 틀린 시도도 남긴다(통과한 기록은 덮어쓰지 않는다).
      progressStore.recordQuiz(grading.courseId, grading.lesson.id, {
        answers: { ...payload },
        correctIds: res.data.results.filter((r) => (isOpenResult(r) ? r.shown : r.correct)).map((r) => r.questionId),
        allCorrect: false,
      });
    }
  }

  function retryWrong() {
    if (!grade) return;
    const wrongIds = grade.results.flatMap((r) => (!isOpenResult(r) && !r.correct ? [r.questionId] : []));
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !wrongIds.includes(id))));
    setGrade(null);
    setPhase("answering");
    const first = wrongIds[0];
    if (first) {
      requestAnimationFrame(() => document.getElementById(`${lessonId}-${first}-q`)?.focus());
    }
  }

  function recordSelfCheck(questionId: string, checked: number) {
    if (!grading) return;
    progressStore.saveSelfCheck(grading.courseId, grading.lesson.id, questionId, checked);
    if (!selfCheckTracked.current.has(questionId)) {
      selfCheckTracked.current.add(questionId);
      track("selfcheck_done", { lesson_id: grading.lesson.id });
    }
  }

  /** 결과 화면에 보여 줄 내 답. 쓴 글이 우선이고, 보기를 골랐으면 그 보기 글이다. */
  function mineOf(): Record<string, string> {
    return Object.fromEntries(
      questions.flatMap((q): [string, string][] => {
        if (q.type !== "open") return [];
        const d = drafts[q.id];
        const text = d?.text.trim() || q.choices.find((c) => c.id === d?.choiceId)?.text || "";
        return text ? [[q.id, text]] : [];
      }),
    );
  }

  function updateDraft(id: string, next: Draft) {
    setDrafts((prev) => ({ ...prev, [id]: next }));
  }

  function restart() {
    setDrafts({});
    setAnswers({});
    setGrade(null);
    setRestored(false);
    setPhase("answering");
  }

  // 채점 전후 모두 같은 안내 줄을 위에 둔다(Figma 채점 화면과 같음).
  const lessonSubject = withSubjectParticle(grading ? lessonLabel(grading.lesson) : "이 강");
  const choiceCount = questions.length - openIds.length;
  const introText = hasOpen
    ? `객관식 ${choiceCount}문항을 모두 맞히고, 생각해 보기 ${openIds.length}개는 내 답을 한 번 확인하면 ${lessonSubject} 완료돼요. 틀려도 다시 풀 수 있어요.`
    : `${questions.length}문항을 모두 맞히면 ${lessonSubject} 완료돼요. 틀려도 다시 풀 수 있어요.`;
  const intro =
    grading || showMirror ? (
      <div className="mb-6 flex flex-col gap-1.5">
        {showMirror ? <p className="text-body-sm font-semibold text-text-primary">{MIRROR_NOTE}</p> : null}
        {grading ? <p className="text-body-sm text-text-secondary">{introText}</p> : null}
      </div>
    ) : null;

  if (phase === "graded" && grade && grading) {
    return (
      <NoAdsZone>
        {intro}
        <QuizResult
          lessonId={lessonId}
          questions={questions}
          answers={answers}
          results={grade.results}
          onRetryWrong={retryWrong}
          onReviewConcept={grading.onReviewConcept}
          onRestart={restored || grade.allCorrect ? restart : undefined}
          mine={mineOf()}
          savedSelfChecks={progress.lessons[grading.lesson.id]?.selfChecks}
          onSelfCheck={recordSelfCheck}
        />
        {complete ? (
          <LessonCompleteModal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            courseSlug={grading.courseSlug}
            courseTitle={grading.courseTitle}
            lesson={grading.lesson}
            score={complete.score}
            progress={complete.progress}
            reflection={complete.reflection}
            next={grading.next}
          />
        ) : null}
      </NoAdsZone>
    );
  }

  return (
    <NoAdsZone>
      {intro}
      <form
        data-lesson-id={lessonId}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-5"
      >
        {questions.map((q, index) => (
          <section
            key={q.id}
            aria-labelledby={`${lessonId}-${q.id}-q`}
            className="rounded-panel border border-border-default bg-bg-card px-5 py-6 shadow-card md:px-7 md:py-[26px]"
          >
            <h3
              id={`${lessonId}-${q.id}-q`}
              tabIndex={-1}
              className="mb-3 text-body-lg font-bold leading-snug text-text-primary outline-none"
            >
              <span className="text-accent-strong">Q{index + 1}.</span> {q.question}
              {q.type === "open" ? (
                <span className="ml-2 align-middle text-[0.9375rem] font-bold text-text-secondary">생각해 보기</span>
              ) : q.reviewOf ? (
                <span className="ml-2 align-middle text-[0.9375rem] font-bold text-text-secondary">복습</span>
              ) : null}
            </h3>
            {q.type === "open" ? (
              <QuizOpenInput
                question={q}
                draft={drafts[q.id] ?? EMPTY_DRAFT}
                onChange={(next) => updateDraft(q.id, next)}
              />
            ) : (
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
            )}
          </section>
        ))}
        {grading ? (
          <div className="flex flex-col gap-3">
            <div>
              <Button
                type="submit"
                size="lg"
                disabled={!answered || phase === "grading"}
                aria-describedby={answered ? undefined : submitHintId}
                className="w-full md:w-auto"
              >
                {phase === "grading" ? "채점하는 중" : hasOpen ? "채점하고 모범답안 보기" : "채점하기"}
              </Button>
            </div>
            {answered ? null : (
              <p id={submitHintId} className="text-body-sm text-text-secondary">
                {hasOpen
                  ? `아직 답하지 않은 문제가 ${remaining}개 있어요. 객관식은 보기를 고르고, 생각해 보기는 '내 답 확인하기'를 눌러 주세요.`
                  : `아직 답하지 않은 문제가 ${remaining}개 있어요. 보기를 모두 골라야 채점할 수 있어요.`}
              </p>
            )}
            {error ? (
              <p role="alert" className="text-body-sm text-error-strong">
                {error} 채점하기를 다시 눌러 주세요.
              </p>
            ) : null}
          </div>
        ) : null}
      </form>
    </NoAdsZone>
  );
}
