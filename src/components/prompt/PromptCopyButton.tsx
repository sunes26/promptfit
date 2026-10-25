"use client";

import { Check, Copy, TriangleAlert } from "lucide-react";
import { useCopy } from "@/components/content/useCopy";
import { cn } from "@/components/ui/cn";
import { track } from "@/lib/analytics";

export interface PromptCopyButtonProps {
  text: string;
  promptId: string;
  tool: string;
  label?: string;
  className?: string;
  /** 복사가 끝난 뒤(성공 여부) 알림 */
  onCopied?: (ok: boolean) => void;
}

/** 템플릿 복사 버튼. 분석에는 도구와 템플릿 id만 보낸다(입력한 값은 보내지 않는다). */
export function PromptCopyButton({ text, promptId, tool, label = "복사", className, onCopied }: PromptCopyButtonProps) {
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
          "inline-flex min-h-11 items-center gap-2 rounded-control bg-bg-surface px-4 text-body-sm font-medium text-text-primary hover:bg-bg-surface-2",
          status === "failed" && "text-pen-red",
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
