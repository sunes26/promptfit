"use client";

import { ToolOpenLink } from "@/components/prompt/ToolOpenLink";
import { CopyButton } from "./CopyButton";
import type { PromptTool } from "./prompt-links";

export interface PromptActionsProps {
  text: string;
  tool: PromptTool;
  openUrl?: string;
}

/** 어두운 프롬프트 상자 머리줄(시안 33:236): 왼쪽 "프롬프트 예시", 오른쪽 AI 열기 + 파란 복사 버튼. */
export function PromptActions({ text, tool, openUrl }: PromptActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-1 pt-3">
      <span className="mr-auto text-label text-text-disabled">프롬프트 예시</span>
      <ToolOpenLink tool={tool} text={text} openUrl={openUrl} />
      <CopyButton text={text} tool={tool} variant="primary" />
    </div>
  );
}
