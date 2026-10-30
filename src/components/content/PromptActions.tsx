"use client";

import { ToolOpenLink } from "@/components/prompt/ToolOpenLink";
import { CopyButton } from "./CopyButton";
import type { PromptTool } from "./prompt-links";

export interface PromptActionsProps {
  text: string;
  tool: PromptTool;
  openUrl?: string;
}

/** 프롬프트 상자 아래 줄: 왼쪽 AI 열기 버튼, 오른쪽 복사(템플릿 미리보기와 같은 모양). */
export function PromptActions({ text, tool, openUrl }: PromptActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border-default bg-bg-surface px-4 py-3">
      <ToolOpenLink tool={tool} text={text} openUrl={openUrl} />
      <CopyButton text={text} tool={tool} variant="primary" className="ml-auto" />
    </div>
  );
}
