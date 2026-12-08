"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Check, X } from "lucide-react";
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

const MARK_FILLED: Partial<Record<QuizOptionState, string>> = {
  correct: "bg-teal",
  wrong: "bg-error",
};

function RadioMark({ state }: { state: QuizOptionState }) {
  const filled = MARK_FILLED[state];
  if (filled) {
    const Icon = state === "correct" ? Check : X;
    return (
      <span aria-hidden="true" className={clsx("grid size-5 shrink-0 place-items-center rounded-full text-text-inverse", filled)}>
        <Icon size={13} strokeWidth={3} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "relative inline-block size-5 shrink-0 rounded-full border-[1.5px] bg-bg-card",
        state === "selected" ? "border-accent" : "border-border-strong",
      )}
    >
      {state === "selected" ? <span className="absolute inset-[3px] rounded-full bg-accent" /> : null}
    </span>
  );
}

/** 키트 29:5 퀴즈 선택지: 높이 44·모서리 12. 상태 테두리는 border 1px + ring 1px = 2px(글자 밀림 없음). */
const OPTION_STATE: Record<QuizOptionState, string> = {
  default: "border-border-strong bg-bg-card",
  selected: "border-accent bg-accent-weak ring-1 ring-accent",
  correct: "border-teal bg-teal-weak ring-1 ring-teal",
  wrong: "border-error bg-error-weak ring-1 ring-error",
};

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
        "flex min-h-11 w-full items-center gap-3 rounded-button border px-4 py-2.5 text-left text-body-sm font-medium text-text-primary transition-colors",
        OPTION_STATE[state],
        !disabled && state === "default" && "hover:border-accent-border hover:bg-bg-surface",
      )}
    >
      <RadioMark state={state} />
      <span className="flex-1">{label}</span>
      {state === "correct" ? <span className="text-[0.9375rem] font-bold text-teal-strong">정답</span> : null}
      {state === "wrong" ? <span className="text-[0.9375rem] font-bold text-error-strong">오답</span> : null}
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
    const active =
      radios.find((r) => r.getAttribute("aria-checked") === "true" && !r.disabled) ??
      radios.find((r) => !r.disabled);
    radios.forEach((r) => r.setAttribute("tabindex", r === active ? "0" : "-1"));
  });

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="flex flex-col gap-2.5"
    >
      {children}
    </div>
  );
}
