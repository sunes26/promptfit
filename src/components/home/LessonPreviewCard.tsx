import { Check, Send } from "lucide-react";
import type { PublicLesson } from "@/lib/content";

interface Props {
  lesson: PublicLesson;
}

/** 초급 3강 내용을 줄여 보여 주는 고정 미리보기. 데이터 요청 없음. */
export function LessonPreviewCard({ lesson }: Props) {
  const firstQuestion = lesson.quiz[0];
  return (
    <figure
      aria-label="초급 코스 3강 미리보기"
      className="m-0 rounded-card border border-border-default bg-bg-surface p-5 md:p-7"
    >
      <figcaption className="flex items-start justify-between gap-4">
        <div>
          <p className="text-label text-text-secondary">강의 미리보기 · 초급 코스 3강</p>
          <p className="mt-1 text-body font-semibold">{lesson.title}</p>
        </div>
        <p className="shrink-0 text-caption text-text-secondary">{lesson.minutes}분</p>
      </figcaption>

      <p className="mt-5 text-label text-text-secondary">① 막연하게 물으면 답이 막연해요</p>
      <div className="mt-2 rounded-chat border border-border-default bg-bg-card px-4 py-3">
        <p className="text-body-sm">
          <span className="pen-underline">회의록 정리해 줘</span>
        </p>
        <p className="mt-2 text-label text-text-tertiary">ChatGPT</p>
      </div>
      <p className="pen mt-1 pl-6">누가 볼 거예요?</p>

      <p className="mt-2 text-label font-medium text-accent">
        ② 무엇을·누구에게·어떤 형식으로·얼마나를 넣으면
      </p>
      <div className="mt-2 rounded-chat border border-text-primary bg-bg-card px-4 py-3">
        <p className="text-body-sm">
          아래 회의록을 <span className="hl">팀장님 보고용</span>으로 정리해 줘.{" "}
          <span className="hl">결정된 것 3줄</span>로 먼저 요약하고, 담당자별 할 일은{" "}
          <span className="hl">담당자 | 할 일 | 마감일 표</span>로 줘. 전체가{" "}
          <span className="hl">한 화면 안에</span> 들어가게 짧게.
        </p>
        <div className="mt-3 flex items-center justify-between text-label text-text-secondary">
          <span>ChatGPT</span>
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-text-primary text-text-inverse">
            <Send aria-hidden="true" strokeWidth={1.75} className="size-4" />
          </span>
        </div>
      </div>

      {firstQuestion ? (
        <>
          <p className="mt-5 text-label text-text-secondary">③ 확인 퀴즈 {lesson.quiz.length}문항</p>
          <div className="mt-2 rounded-card border border-border-strong bg-bg-card px-4 py-3">
            <p className="text-caption font-semibold">{firstQuestion.question}</p>
            <ul className="mt-2 space-y-1.5">
              {firstQuestion.options.slice(0, 2).map((o) => (
                <li key={o.id} className="flex items-center gap-2 text-caption text-text-secondary">
                  <Check aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-text-tertiary" />
                  {o.text}
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </figure>
  );
}
