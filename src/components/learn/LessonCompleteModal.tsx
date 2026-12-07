"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { lessonLabel } from "./lesson-label";
import { requestCourse } from "./quizClient";

export interface LessonCompleteModalProps {
  open: boolean;
  onClose: () => void;
  courseSlug: string;
  courseTitle: string;
  lesson: { order: number; title: string; code?: string; track?: "core" | "optional" };
  score: { correct: number; total: number };
  progress: { done: number; total: number; complete: boolean };
  /** 서술·수정형(생각해 보기) 문항 수. 점수(객관식)와 따로 보여 준다. */
  reflection?: number;
  next?: { href: string; title: string; label?: string };
}

const MIN_REQUEST = 5;
const MAX_REQUEST = 300;

function CourseRequestLine() {
  const uid = useId();
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "pending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < MIN_REQUEST) {
      setError("5자 이상 적어 주세요. 한 문장이면 충분해요.");
      return;
    }
    setError(null);
    setState("pending");
    const result = await requestCourse(trimmed, "lesson-complete");
    if (result.ok) {
      setState("sent");
      return;
    }
    setError(result.message);
    setState("idle");
  }

  return (
    <form onSubmit={submit} className="border-t border-border-default pt-5" noValidate>
      <label htmlFor={`${uid}-req`} className="text-body-sm font-semibold text-text-primary">
        다음에 배우고 싶은 강의가 있나요?
      </label>
      {state === "sent" ? (
        <p role="status" className="mt-3 text-body-sm text-text-secondary">
          요청을 받았어요. 고마워요.
        </p>
      ) : (
        <>
          <div className="mt-3 flex gap-2">
            <input
              id={`${uid}-req`}
              value={text}
              maxLength={MAX_REQUEST}
              onChange={(e) => setText(e.target.value)}
              placeholder="예) 엑셀 표 정리하는 법"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${uid}-err` : undefined}
              className="h-11 min-w-0 flex-1 rounded-control border border-border-input bg-bg-card px-3.5 text-body-sm text-text-primary placeholder:text-text-placeholder"
            />
            <Button type="submit" variant="secondary" disabled={state === "pending"}>
              {state === "pending" ? "보내는 중" : "요청 보내기"}
            </Button>
          </div>
          {error ? (
            <p id={`${uid}-err`} role="alert" className="mt-2 text-caption text-error-strong">
              {error}
            </p>
          ) : null}
        </>
      )}
    </form>
  );
}

export function LessonCompleteModal({
  open,
  onClose,
  courseSlug,
  courseTitle,
  lesson,
  score,
  progress,
  reflection = 0,
  next,
}: LessonCompleteModalProps) {
  const titleId = useId();
  const courseHref = `/courses/${courseSlug}`;
  const primary = progress.complete
    ? { href: `${courseHref}/complete`, label: "코스 수료 화면 보기" }
    : next
      ? { href: next.href, label: `다음 강 듣기: ${next.title}` }
      : undefined;

  return (
    <Modal open={open} onClose={onClose} eyebrow={`${lessonLabel(lesson)} · 확인 퀴즈`} titleId={titleId}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span
            role="img"
            aria-label={`${score.total}문항 중 ${score.correct}문항 정답`}
            className="inline-flex h-[84px] min-w-[144px] items-center justify-center rounded-full bg-teal-weak px-5 text-h1 font-bold text-teal-strong"
          >
            {score.correct}/{score.total}
          </span>
          <p className="text-body-sm font-bold text-teal-strong">
            다 맞았어요!{reflection > 0 ? ` 생각해 보기 ${reflection}개도 확인했어요.` : ""}
          </p>
        </div>

        <div>
          <h2 id={titleId} className="text-h2 font-bold text-text-primary">
            {`${lessonLabel(lesson)} 완료`}
          </h2>
          <p className="mt-1 text-body-sm text-text-secondary">
            {`「${lesson.title}」을 마쳤어요.`}
            {progress.complete
              ? ` ${courseTitle}를 모두 들었어요.`
              : next
                ? " 다음 강이 열렸어요."
                : ""}
          </p>
        </div>

        <div className="border-y border-border-default py-4">
          <div className="mb-2 flex items-baseline justify-between text-body-sm">
            <span className="font-semibold text-text-primary">{courseTitle} 진도</span>
            <span className="font-semibold text-text-primary">
              {progress.done}/{progress.total}
            </span>
          </div>
          <ProgressBar value={progress.done} max={progress.total} label={`${courseTitle} 진도`} />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-label font-semibold text-text-secondary">다음에 할 일</p>
          {primary ? (
            <Button
              href={primary.href}
              size="lg"
              onClick={onClose}
              className="!whitespace-normal text-center"
            >
              {primary.label}
            </Button>
          ) : null}
          <Button href={courseHref} variant="ghost" onClick={onClose}>
            코스로 돌아가기
          </Button>
        </div>

        <CourseRequestLine />
      </div>
    </Modal>
  );
}
