"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import { useCopy, type CopyStatus } from "@/components/content/useCopy";
import { cn } from "@/components/ui/cn";
import { track } from "@/lib/analytics";

export interface PromptCopyButtonProps {
  text: string;
  promptId: string;
  tool: string;
  label?: string;
  className?: string;
  /** primary면 파란 채움·굵은 글자 버튼(주요 동작) */
  variant?: PromptCopyVariant;
  /** lg는 높이 48·모서리 12·글자 16(모바일 아래 막대), md는 높이 44·모서리 10·글자 15 */
  size?: "md" | "lg";
  /** true면 좁은 화면(md 미만)에서 숨긴다(아래 복사 막대가 따로 있을 때) */
  hideOnMobile?: boolean;
  /** 복사가 끝난 뒤(성공 여부) 알림 */
  onCopied?: (ok: boolean) => void;
}

export type PromptCopyVariant = "surface" | "primary";

const SIZE = {
  md: "min-h-11 rounded-control text-body-sm",
  lg: "min-h-12 rounded-button text-body",
} as const;

/** 상태마다 색 묶음을 통째로 고른다(cn은 클래스 충돌을 풀지 않아서 덮어쓰기에 기대지 않는다). */
export function promptCopyTone(variant: PromptCopyVariant, status: CopyStatus): string {
  if (variant === "primary") {
    return status === "failed"
      ? "bg-pen-red font-bold text-text-inverse"
      : "bg-accent font-bold text-text-inverse hover:bg-accent-strong";
  }
  return status === "failed"
    ? "bg-bg-surface font-medium text-pen-red hover:bg-bg-surface-2"
    : "bg-bg-surface font-medium text-text-primary hover:bg-bg-surface-2";
}

/** 템플릿 복사 버튼. 분석에는 도구와 템플릿 id만 보낸다(입력한 값은 보내지 않는다). */
export function PromptCopyButton({
  text,
  promptId,
  tool,
  label = "복사",
  className,
  variant = "surface",
  size = "md",
  hideOnMobile = false,
  onCopied,
}: PromptCopyButtonProps) {
  const { status, copy } = useCopy();

  const onClick = async (): Promise<void> => {
    const ok = await copy(text);
    if (ok) track("prompt_copy", { tool, prompt_id: promptId });
    onCopied?.(ok);
  };

  const Icon = status === "copied" ? Check : status === "failed" ? TriangleAlert : Copy;
  const shown = status === "copied" ? "복사됨" : status === "failed" ? "복사 실패" : label;

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-2 px-4",
          SIZE[size],
          promptCopyTone(variant, status),
          hideOnMobile && "max-md:hidden",
          className,
        )}
      >
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        {shown}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status === "copied" ? "클립보드에 복사했어요" : status === "failed" ? "복사하지 못했어요. 직접 선택해서 복사해 주세요" : ""}
      </span>
    </>
  );
}
