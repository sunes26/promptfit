"use client";

import { AlertCircle, Check } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import clsx from "clsx";
import { COURSE_REQUEST_MESSAGES } from "@/lib/course-request-shared";

export interface CourseRequestValue {
  text: string;
  tools: readonly string[];
}

export interface CourseRequestFormProps {
  onSubmit?: (value: CourseRequestValue) => void | Promise<void>;
  popularTopics?: readonly string[];
}

const TOOLS = ["ChatGPT", "Claude", "Gemini", "이미지·영상 AI", "코딩 AI", "잘 모르겠어요"] as const;
const UNSURE = "잘 모르겠어요";
const DEFAULT_TOPICS = ["엑셀 자동화", "PPT 만들기", "영상 자막", "블로그 글쓰기", "논문 요약"] as const;
const MIN_LENGTH = 5;
const MAX_LENGTH = 300;

const chipClass = "inline-flex min-h-11 items-center rounded-control border px-3.5 text-caption font-medium";

export function CourseRequestForm({ onSubmit, popularTopics = DEFAULT_TOPICS }: CourseRequestFormProps) {
  const uid = useId();
  const textId = `${uid}-text`;
  const errorId = `${uid}-error`;
  const [text, setText] = useState("");
  const [tools, setTools] = useState<readonly string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  function toggleTool(tool: string) {
    setTools((prev) => {
      if (prev.includes(tool)) return prev.filter((t) => t !== tool);
      return tool === UNSURE ? [tool] : [...prev.filter((t) => t !== UNSURE), tool];
    });
  }

  function addTopic(topic: string) {
    setText((prev) => {
      const next = prev.trim() ? `${prev.trim()} ${topic}` : topic;
      return next.slice(0, MAX_LENGTH);
    });
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (String(form.get("website") ?? "") !== "") {
      // 봇이 채운 숨은 칸: 성공한 것처럼 보이되 아무것도 보내지 않는다.
      setSent(true);
      return;
    }
    const trimmed = text.trim();
    if (trimmed.length < MIN_LENGTH) {
      setError(COURSE_REQUEST_MESSAGES.tooShort);
      return;
    }
    setError(null);
    setPending(true);
    try {
      await onSubmit?.({ text: trimmed, tools });
      setSent(true);
    } catch (err: unknown) {
      // 전송 함수가 던진 Error.message는 사용자에게 보여 줄 문장이다(400·429 안내 포함).
      setError(err instanceof Error && err.message ? err.message : COURSE_REQUEST_MESSAGES.server);
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setText("");
    setTools([]);
    setSent(false);
  }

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
            <div role="status" className="flex flex-col items-start gap-3 py-4">
              <span className="grid size-8 place-items-center rounded-full bg-accent text-text-inverse">
                <Check aria-hidden="true" strokeWidth={2.25} className="size-4" />
              </span>
              <p className="text-h4 font-semibold text-text-primary">요청을 받았어요</p>
              <p className="text-body-sm text-text-secondary">많이 요청된 주제부터 만들게요. 알려 주셔서 고마워요.</p>
              <button
                type="button"
                onClick={reset}
                className={clsx(chipClass, "border-border-strong bg-bg-card text-text-primary")}
              >
                하나 더 보내기
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div>
                <label htmlFor={textId} className="text-body-sm font-semibold text-text-primary">
                  어떤 걸 배우고 싶나요?
                </label>
                <textarea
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
                    error ? "border-pen-red" : "border-border-strong",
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
                            ? "border-accent bg-accent-weak text-accent"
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
