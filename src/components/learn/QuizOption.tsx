"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";

export type QuizOptionState = "default" | "selected" | "correct" | "wrong";

export interface QuizOptionProps {
  label: ReactNode;
  state?: QuizOptionState;
  onSelect?: () => void;
  disabled?: boolean;
  /**
   * 이용자가 고른 보기인지. 채점 뒤 정답만 보여 주는 보기(고르지 않은 정답)는 false로 넘긴다.
   * 생략하면 state가 default가 아닐 때 선택된 것으로 본다.
   */
  checked?: boolean;
}

function RadioMark({ state }: { state: QuizOptionState }) {
  if (state === "correct") {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-7 shrink-0 rounded-full border-2 border-pen-red"
      />
    );
  }
  if (state === "wrong") {
    return (
      <span aria-hidden="true" className="relative inline-block size-5 shrink-0">
        <span className="absolute inset-0 rounded-full border-[1.5px] border-border-strong" />
        <svg viewBox="0 0 28 28" className="absolute -inset-1 size-7">
          <line
            x1="5"
            y1="23"
            x2="23"
            y2="5"
            stroke="var(--color-pen-red)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "relative inline-block size-5 shrink-0 rounded-full border-[1.5px]",
        state === "selected" ? "border-accent" : "border-border-strong",
      )}
    >
      {state === "selected" ? (
        <span className="absolute inset-[3px] rounded-full bg-accent" />
      ) : null}
    </span>
  );
}

export function QuizOption({
  label,
  state = "default",
  onSelect,
  disabled = false,
  checked: checkedProp,
}: QuizOptionProps) {
  const checked = checkedProp ?? state !== "default";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={clsx(
        "flex min-h-[58px] w-full items-center gap-3 rounded-card border px-4 py-3 text-left text-body-sm",
        state === "selected"
          ? "border-accent bg-accent-weak"
          : "border-border-default bg-bg-card",
        state === "wrong" ? "text-text-tertiary" : "text-text-primary",
        !disabled && state === "default" && "hover:border-border-strong",
      )}
    >
      <RadioMark state={state} />
      <span className="flex-1">{label}</span>
      {state === "correct" ? (
        <span className="text-label font-semibold text-pen-red">정답</span>
      ) : null}
      {state === "wrong" ? (
        <span className="text-label font-semibold text-pen-red">오답</span>
      ) : null}
    </button>
  );
}

export interface QuizOptionGroupProps {
  label: string;
  children: ReactNode;
}

/** 라디오 그룹: 화살표 키로 옵션 사이를 이동하고 선택한다. */
export function QuizOptionGroup({ label, children }: QuizOptionGroupProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    const backward = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (!forward && !backward) return;
    const radios = Array.from(
      ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)') ?? [],
    );
    const current = radios.findIndex((node) => node === document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const next = radios[(current + (forward ? 1 : -1) + radios.length) % radios.length];
    next?.focus();
    next?.click();
  }

  // 로빙 tabindex: 그룹 전체가 Tab 한 번에 들어오고, 안에서는 화살표로 이동한다.
  useEffect(() => {
    const radios = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? []);
    const active = radios.find((r) => r.getAttribute("aria-checked") === "true" && !r.disabled)
      ?? radios.find((r) => !r.disabled);
    radios.forEach((r) => r.setAttribute("tabindex", r === active ? "0" : "-1"));
  });

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="flex flex-col gap-3"
    >
      {children}
    </div>
  );
}
