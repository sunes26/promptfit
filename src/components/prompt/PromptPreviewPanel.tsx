"use client";

import { cn } from "@/components/ui/cn";
import type { FillPart } from "./fillTemplate";
import { PromptCopyButton } from "./PromptCopyButton";

export interface PromptPreviewPanelProps {
  segments: readonly FillPart[];
  filled: string;
  promptId: string;
  tool: string;
  onCopied: (ok: boolean) => void;
  /** 모바일 아래 복사 막대가 있으면 좁은 화면에서는 이 복사 버튼을 숨긴다 */
  hideCopyOnMobile?: boolean;
}

/** 완성된 프롬프트 미리보기(4안 33:443, 잉크 바탕). 채운 값은 파란 강조, 남은 빈칸은 [라벨]. */
export function PromptPreviewPanel({
  segments,
  filled,
  promptId,
  tool,
  onCopied,
  hideCopyOnMobile = false,
}: PromptPreviewPanelProps) {
  return (
    <section aria-label="미리보기" className="overflow-hidden rounded-panel bg-bg-inverse">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 md:px-6">
        <p className="text-caption text-text-disabled">완성된 프롬프트</p>
        <PromptCopyButton
          text={filled}
          promptId={promptId}
          tool={tool}
          variant="primary"
          onCopied={onCopied}
          className={cn("rounded-control font-bold", hideCopyOnMobile && "hidden md:inline-flex")}
        />
      </div>
      <p className="whitespace-pre-wrap px-4 pb-6 text-body-sm leading-[1.9] text-text-inverse md:px-6 md:pb-7">
        {segments.map((part, i) =>
          part.kind === "filled" ? (
            <mark key={i} className="hl">
              {part.value}
            </mark>
          ) : part.kind === "blank" ? (
            <span key={i} className="text-text-disabled">
              [{part.label}]
            </span>
          ) : (
            <span key={i}>{part.value}</span>
          ),
        )}
      </p>
    </section>
  );
}
