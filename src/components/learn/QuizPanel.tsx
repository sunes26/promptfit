"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { NoAdsZone } from "@/components/ui/AdSlot";
import { track } from "@/lib/analytics";
import { courseProgress, lessonStatus, progressStore, useHydrated, useProgress } from "@/lib/progress";
import { LessonCompleteModal, type LessonCompleteModalProps } from "./LessonCompleteModal";
import { QuizOption, QuizOptionGroup } from "./QuizOption";
import { QuizResult } from "./QuizResult";
import { requestGrade, type QuizGradeData } from "./quizClient";

export interface QuizPanelQuestion {
  id: string;
  question: string;
  options: readonly { id: string; text: string }[];
}

/** 채점·진도 저장에 필요한 강의 정보. 없으면 보기만 고르는 읽기용 퀴즈가 된다. */
export interface QuizGradingContext {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  lesson: { id: string; slug: string; title: string; order: number };
  /** 코스의 공개된 강의 id (강의 순서대로) */
  lessonIds: readonly string[];
  /** 코스 전체 강의 수(공개 전 강의 포함). 이만큼 끝내야 수료다. */
  totalLessons: number;
  next?: { href: string; title: string };
  onReviewConcept: () => void;
}

export interface QuizPanelProps {
  lessonId: string;
  questions: readonly QuizPanelQuestion[];
  grading?: QuizGradingContext;
}

type Answers = Readonly<Record<string, string>>;
type Phase = "answering" | "grading" | "graded";
type CompleteData = Pick<LessonCompleteModalProps, "score" | "progress">;

export function QuizPanel({ lessonId, questions, grading }: QuizPanelProps) {
  const [answers, setAnswers] = useState<Answers>({});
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
  const answered = questions.every((q) => answers[q.id] !== undefined);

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
      setGrade(res.data);
      setPhase("graded");
      setRestored(true);
    });
  }, [grading, hydrated, progress]);

  const pass = useCallback((ctx: QuizGradingContext, data: QuizGradeData, given: Answers) => {
    restoreTried.current = true;
    const before = lessonStatus(progressStore.getSnapshot(), ctx.lesson.id);
    progressStore.recordQuiz(ctx.courseId, ctx.lesson.id, {
      answers: { ...given },
      correctIds: data.results.filter((r) => r.correct).map((r) => r.questionId),
      allCorrect: true,
    });
    progressStore.completeLesson(ctx.courseId, ctx.lesson.id);
    if (before !== "done" && !completeTracked.current) {
      completeTracked.current = true;
      track("lesson_complete", { lesson_id: ctx.lesson.id });
    }
    const cp = courseProgress(progressStore.getSnapshot(), ctx.courseId, [...ctx.lessonIds]);
    // 수료 기준은 코스 전체 강의 수다(코스 화면·수료 화면과 같은 기준).
    const total = Math.max(ctx.totalLessons, cp.total);
    const courseDone = cp.done >= total;
    if (courseDone) progressStore.awardBadge(ctx.courseId);
    setComplete({
      score: { correct: data.results.length, total: data.results.length },
      progress: { done: cp.done, total, complete: courseDone },
    });
    setModalOpen(true);
  }, []);

  async function submit() {
    if (!grading || !answered || phase === "grading") return;
    setPhase("grading");
    setError(null);
    const res = await requestGrade(grading.lesson.id, answers);
    if (!res.ok) {
      setError(res.message);
      setPhase("answering");
      return;
    }
    track("quiz_submit", { lesson_id: grading.lesson.id });
    setGrade(res.data);
    setPhase("graded");
    setRestored(false);
    if (res.data.allCorrect) {
      pass(grading, res.data, answers);
    } else if (!progressStore.getSnapshot().lessons[grading.lesson.id]?.quizPassedAt) {
      // 아직 통과 전이면 틀린 시도도 남긴다(통과한 기록은 덮어쓰지 않는다).
      progressStore.recordQuiz(grading.courseId, grading.lesson.id, {
        answers: { ...answers },
        correctIds: res.data.results.filter((r) => r.correct).map((r) => r.questionId),
        allCorrect: false,
      });
    }
  }

  function retryWrong() {
    if (!grade) return;
    const wrongIds = grade.results.filter((r) => !r.correct).map((r) => r.questionId);
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !wrongIds.includes(id))));
    setGrade(null);
    setPhase("answering");
    const first = wrongIds[0];
    if (first) {
      requestAnimationFrame(() => document.getElementById(`${lessonId}-${first}-q`)?.focus());
    }
  }

  function restart() {
    setAnswers({});
    setGrade(null);
    setRestored(false);
    setPhase("answering");
  }

  // 채점 전후 모두 같은 안내 줄을 위에 둔다(Figma 채점 화면과 같음).
  const intro = grading ? (
    <p className="mb-6 text-body-sm text-text-secondary">
      {`${questions.length}문항을 모두 맞히면 ${grading.lesson.order}강이 완료돼요. 틀려도 다시 풀 수 있어요.`}
    </p>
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
        {grading ? (
          <div className="flex flex-col gap-3">
            <div>
              <Button
                type="submit"
                size="lg"
                disabled={!answered || phase === "grading"}
                className="w-full md:w-auto"
              >
                {phase === "grading" ? "채점하는 중" : "채점하기"}
              </Button>
            </div>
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
