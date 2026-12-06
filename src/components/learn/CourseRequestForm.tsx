"use client";

import { AlertCircle, Check } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import clsx from "clsx";
import {
  REQUEST_MAX_LENGTH as MAX_LENGTH,
  REQUEST_TOOLS as TOOLS,
  useCourseRequestForm,
  type CourseRequestSubmit,
} from "./useCourseRequestForm";

export type { CourseRequestValue } from "./useCourseRequestForm";

export interface CourseRequestFormProps {
  onSubmit?: CourseRequestSubmit;
  popularTopics?: readonly string[];
}

const DEFAULT_TOPICS = ["엑셀 자동화", "PPT 만들기", "영상 자막", "블로그 글쓰기", "논문 요약"] as const;

const chipClass = "inline-flex min-h-11 items-center rounded-control border px-3.5 text-caption font-medium";

function SentMessage({ onReset }: { onReset: () => void }) {
  const titleRef = useRef<HTMLParagraphElement>(null);
  // 보낸 뒤 폼이 사라지므로 초점을 접수 안내로 옮긴다(키보드·화면 읽기 사용자가 제자리를 잃지 않게).
  useEffect(() => titleRef.current?.focus(), []);
  return (
    <div role="status" className="flex flex-col items-start gap-3 py-4">
      <span className="grid size-8 place-items-center rounded-full bg-accent text-text-inverse">
        <Check aria-hidden="true" strokeWidth={2.25} className="size-4" />
      </span>
      <p ref={titleRef} tabIndex={-1} className="text-h4 font-semibold text-text-primary">
        요청을 받았어요
      </p>
      <p className="text-body-sm text-text-secondary">많이 요청된 주제부터 만들게요. 알려 주셔서 고마워요.</p>
      <button
        type="button"
        onClick={onReset}
        className={clsx(chipClass, "border-border-strong bg-bg-card text-text-primary")}
      >
        하나 더 보내기
      </button>
    </div>
  );
}

/** 홈 화면의 큰 코스 요청 폼. 코스 목록은 같은 규칙의 CourseRequestBand를 쓴다. */
export function CourseRequestForm({ onSubmit, popularTopics = DEFAULT_TOPICS }: CourseRequestFormProps) {
  const uid = useId();
  const textId = `${uid}-text`;
  const errorId = `${uid}-error`;
  const { text, tools, error, sent, pending, setText, toggleTool, addTopic, handleSubmit, reset } =
    useCourseRequestForm(onSubmit);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const refocusText = useRef(false);

  // "하나 더 보내기"로 폼이 다시 그려지면 입력칸으로 초점을 돌려준다.
  useEffect(() => {
    if (!sent && refocusText.current) {
      refocusText.current = false;
      textRef.current?.focus();
    }
  }, [sent]);

  const sendAnother = () => {
    refocusText.current = true;
    reset();
  };

  return (
    <section className="rounded-card bg-bg-surface px-4 py-10 md:px-10 md:py-14">
      <div className="mx-auto grid max-w-content gap-8 md:grid-cols-2 md:gap-16">
        <div>
          <h2 className="text-h3 font-bold text-text-primary md:text-h2">이런 강의가 있으면 좋겠어요</h2>
          <p className="mt-3 text-body-sm text-text-secondary">
            배우고 싶은 내용을 알려 주세요. 많이 요청된 주제부터 강의와 가이드로 만들어요.
          </p>
          <p className="mt-6 text-caption font-semibold text-text-secondary">요즘 많이 요청된 주제</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {popularTopics.map((topic) => (
              <li key={topic}>
                <button
                  type="button"
                  onClick={() => addTopic(topic)}
                  disabled={sent}
                  className={clsx(chipClass, "border-border-default bg-bg-card text-text-primary")}
                >
                  {topic}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-card border border-border-default bg-bg-card p-5 md:p-6">
          {sent ? (
            <SentMessage onReset={sendAnother} />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div>
                <label htmlFor={textId} className="text-body-sm font-semibold text-text-primary">
                  어떤 걸 배우고 싶나요?
                </label>
                <textarea
                  ref={textRef}
                  id={textId}
                  name="text"
                  value={text}
                  maxLength={MAX_LENGTH}
                  rows={4}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="예) ChatGPT로 엑셀 표를 정리하는 법을 처음부터 알고 싶어요"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className={clsx(
                    "mt-2 block min-h-28 w-full resize-y rounded-control border bg-bg-card px-3.5 py-3 text-body-sm text-text-primary placeholder:text-text-tertiary",
                    error ? "border-pen-red" : "border-border-input",
                  )}
                />
                {error ? (
                  <p
                    id={errorId}
                    role="alert"
                    className="mt-2 flex items-start gap-1.5 text-caption text-pen-red"
                  >
                    <AlertCircle aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
                    {error}
                  </p>
                ) : null}
              </div>

              <fieldset>
                <legend className="text-body-sm">
                  <span className="font-semibold text-text-primary">주로 쓰는 AI</span>{" "}
                  <span className="text-caption text-text-tertiary">선택</span>
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TOOLS.map((tool) => {
                    const on = tools.includes(tool);
                    return (
                      <button
                        key={tool}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTool(tool)}
                        className={clsx(
                          chipClass,
                          on
                            ? "border-accent bg-accent-weak text-accent-strong"
                            : "border-border-default bg-bg-card text-text-primary",
                        )}
                      >
                        {on ? <Check aria-hidden="true" strokeWidth={2} className="mr-1 size-4" /> : null}
                        {tool}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  웹사이트
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-caption text-text-secondary">
                  로그인 없이 보낼 수 있어요 · {text.length} / {MAX_LENGTH}자
                </p>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-accent px-6 text-body-sm font-semibold text-text-inverse hover:bg-accent-strong disabled:opacity-60"
                >
                  요청 보내기
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
