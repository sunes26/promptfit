"use client";

import { AlertCircle, Check } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import clsx from "clsx";
import {
  REQUEST_MAX_LENGTH,
  REQUEST_TOOLS,
  useCourseRequestForm,
  type CourseRequestSubmit,
} from "./useCourseRequestForm";

export interface CourseRequestBandProps {
  onSubmit?: CourseRequestSubmit;
}

const CHIP = "inline-flex min-h-11 items-center gap-1 rounded-full border px-3.5 text-caption font-medium";
/** 시안은 틸(teal) 채움이지만 흰 14px 글자 대비가 AA 미달이라 teal-strong을 쓴다. */
const SUBMIT =
  "inline-flex min-h-[46px] shrink-0 items-center justify-center rounded-button bg-teal-strong px-[22px] text-body-sm font-bold text-text-inverse transition-colors hover:bg-bg-inverse disabled:bg-bg-surface-2 disabled:text-text-disabled";

function SentNote({ onReset }: { onReset: () => void }) {
  const messageRef = useRef<HTMLParagraphElement>(null);
  // 보낸 뒤 폼이 사라지므로 초점을 접수 안내로 옮긴다(키보드·화면 읽기 사용자가 제자리를 잃지 않게).
  useEffect(() => messageRef.current?.focus(), []);
  return (
    <div role="status" className="flex flex-wrap items-center gap-3">
      <span className="grid size-8 place-items-center rounded-full bg-teal-strong text-text-inverse">
        <Check aria-hidden="true" strokeWidth={2.25} className="size-4" />
      </span>
      <p ref={messageRef} tabIndex={-1} className="text-body-sm font-bold text-text-primary">
        요청을 받았어요. 고마워요.
      </p>
      <button
        type="button"
        onClick={onReset}
        className={clsx(CHIP, "border-border-strong bg-bg-card text-text-primary")}
      >
        하나 더 보내기
      </button>
    </div>
  );
}

/** 코스 목록 아래 민트 요청 띠(시안 31:98). 검증·전송 규칙은 홈의 큰 폼과 같다. */
export function CourseRequestBand({ onSubmit }: CourseRequestBandProps) {
  const uid = useId();
  const textId = `${uid}-text`;
  const errorId = `${uid}-error`;
  const form = useCourseRequestForm(onSubmit);
  const inputRef = useRef<HTMLInputElement>(null);
  const refocusInput = useRef(false);

  // "하나 더 보내기"로 폼이 다시 그려지면 입력칸으로 초점을 돌려준다.
  useEffect(() => {
    if (!form.sent && refocusInput.current) {
      refocusInput.current = false;
      inputRef.current?.focus();
    }
  }, [form.sent]);

  const sendAnother = () => {
    refocusInput.current = true;
    form.reset();
  };

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className="flex flex-col gap-6 rounded-panel bg-bg-mint px-6 py-8 md:px-11 md:py-9 lg:flex-row lg:items-start lg:justify-between"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={`${uid}-title`} className="text-h3 font-bold text-text-primary">
          배우고 싶은 코스가 없나요?
        </h2>
        <p className="text-body-sm text-text-secondary">
          필요한 코스를 알려 주시면 다음에 만들 때 참고할게요.
        </p>
      </div>

      {form.sent ? (
        <SentNote onReset={sendAnother} />
      ) : (
        <form onSubmit={form.handleSubmit} noValidate className="flex w-full flex-col gap-3 lg:max-w-[520px]">
          <label htmlFor={textId} className="text-caption font-bold text-text-primary">
            어떤 걸 배우고 싶나요?
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              ref={inputRef}
              id={textId}
              name="text"
              value={form.text}
              maxLength={REQUEST_MAX_LENGTH}
              onChange={(event) => form.setText(event.target.value)}
              placeholder="예) 발표 자료 만들기"
              aria-invalid={form.error ? true : undefined}
              aria-describedby={form.error ? errorId : undefined}
              className={clsx(
                "h-[46px] min-w-0 flex-1 rounded-button border bg-bg-card px-4 text-body-sm text-text-primary placeholder:text-text-placeholder",
                form.error ? "border-error" : "border-border-input",
              )}
            />
            <button type="submit" disabled={form.pending} className={SUBMIT}>
              요청 보내기
            </button>
          </div>
          {form.error ? (
            <p id={errorId} role="alert" className="flex items-start gap-1.5 text-caption text-error-strong">
              <AlertCircle aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
              {form.error}
            </p>
          ) : null}
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">주로 쓰는 AI (선택)</legend>
            <span aria-hidden="true" className="mr-1 text-caption text-text-secondary">
              주로 쓰는 AI
            </span>
            {REQUEST_TOOLS.map((tool) => {
              const on = form.tools.includes(tool);
              return (
                <button
                  key={tool}
                  type="button"
                  aria-pressed={on}
                  onClick={() => form.toggleTool(tool)}
                  className={clsx(
                    CHIP,
                    on
                      ? "border-accent bg-accent-weak text-accent-strong"
                      : "border-border-strong bg-bg-card text-text-secondary",
                  )}
                >
                  {on ? <Check aria-hidden="true" strokeWidth={2} className="size-3.5" /> : null}
                  {tool}
                </button>
              );
            })}
          </fieldset>
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>
              웹사이트
              <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
        </form>
      )}
    </section>
  );
}
