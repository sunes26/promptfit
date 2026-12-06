"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { track } from "@/lib/analytics";
import { useCopy } from "./useCopy";

export interface CopyButtonProps {
  text: string;
  /** 분석 이벤트에 붙는 도구 이름 */
  tool?: string;
  label?: string;
  /** 같은 버튼이 여러 개일 때 무엇을 복사하는지 알려 주는 읽기용 이름 */
  ariaLabel?: string;
  className?: string;
  /** primary면 파란 채움 버튼(주요 동작) */
  variant?: "surface" | "primary";
}

export function CopyButton({ text, tool = "etc", label = "복사", ariaLabel, className, variant = "surface" }: CopyButtonProps) {
  const { status, copy } = useCopy();

  const onClick = async () => {
    const ok = await copy(text);
    if (ok) track("prompt_copy", { tool });
  };

  const Icon = status === "copied" ? Check : status === "failed" ? TriangleAlert : Copy;
  const text_ = status === "copied" ? "복사됨" : status === "failed" ? "복사 실패" : label;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-button px-4 text-body-sm font-bold transition-colors",
          variant === "primary"
            ? "bg-accent text-text-inverse hover:bg-accent-strong"
            : "border border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface",
          status === "copied" && variant === "surface" && "border-teal text-teal-strong",
          status === "failed" && (variant === "primary" ? "bg-error-strong hover:bg-error-strong" : "text-error-strong"),
          className,
        )}
      >
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        {text_}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status === "copied" ? "클립보드에 복사했어요" : status === "failed" ? "복사하지 못했어요. 직접 선택해서 복사해 주세요" : ""}
      </span>
    </>
  );
}
