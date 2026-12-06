"use client";

import type { ReactNode } from "react";
import { PromptCopyButton } from "./PromptCopyButton";

export interface MobileCopyBarProps {
  text: string;
  promptId: string;
  tool: string;
  onCopied: (ok: boolean) => void;
  /** 복사 버튼 왼쪽(예: 아이콘만 있는 저장 버튼) */
  start?: ReactNode;
}

/**
 * 모바일 상세 화면 아래 복사 막대(4안 36:224). fixed가 아니라 sticky라서
 * 감싼 영역(빈칸 채우기 + 본문)이 끝나면 제자리에 멈추고, 푸터나 마지막 글을 가리지 않는다.
 * 안전 영역(홈 표시줄)만큼 아래 여백을 더한다.
 */
export function MobileCopyBar({ text, promptId, tool, onCopied, start }: MobileCopyBarProps) {
  return (
    <div
      data-testid="mobile-copy-bar"
      data-mobile-bar="sticky"
      className="sticky bottom-0 z-30 -mx-5 mt-10 border-t border-border-default bg-bg-page px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:hidden"
    >
      <div className="flex items-center gap-2.5">
        {start}
        <PromptCopyButton
          text={text}
          promptId={promptId}
          tool={tool}
          variant="primary"
          label="프롬프트 복사하기"
          onCopied={onCopied}
          size="lg"
          className="flex-1 justify-center"
        />
      </div>
    </div>
  );
}
