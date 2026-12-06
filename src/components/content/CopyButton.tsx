"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { track } from "@/lib/analytics";
import { useCopy, type CopyStatus } from "./useCopy";

export interface CopyButtonProps {
  text: string;
  /** 분석 이벤트에 붙는 도구 이름 */
  tool?: string;
  label?: string;
  /** 같은 버튼이 여러 개일 때 무엇을 복사하는지 알려 주는 읽기용 이름 */
  ariaLabel?: string;
  className?: string;
  /** primary면 파란 채움 버튼(주요 동작) */
  variant?: CopyButtonVariant;
  /** sm은 좌우 12·글자 12(카드 안 좁은 자리), md는 좌우 16·글자 15 */
  size?: "sm" | "md";
}

export type CopyButtonVariant = "surface" | "primary";

const SIZE = { sm: "px-3 text-label", md: "px-4 text-body-sm" } as const;

/** 상태마다 색 묶음을 통째로 고른다(cn은 클래스 충돌을 풀지 않아서 덮어쓰기에 기대지 않는다). */
export function copyButtonTone(variant: CopyButtonVariant, status: CopyStatus): string {
  if (variant === "primary") {
    return status === "failed"
      ? "bg-error-strong text-text-inverse"
      : "bg-accent text-text-inverse hover:bg-accent-strong";
  }
  const color =
    status === "copied"
      ? "border-teal text-teal-strong"
      : status === "failed"
        ? "border-border-strong text-error-strong"
        : "border-border-strong text-text-primary";
  return cn("border bg-bg-card hover:bg-bg-surface", color);
}

export function CopyButton({
  text,
  tool = "etc",
  label = "복사",
  ariaLabel,
  className,
  variant = "surface",
  size = "md",
}: CopyButtonProps) {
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
          "inline-flex min-h-11 items-center gap-2 rounded-button font-bold transition-colors",
          SIZE[size],
          copyButtonTone(variant, status),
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
