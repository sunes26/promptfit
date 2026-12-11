"use client";

import { ArrowUpRight, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { segmentBlanks } from "@/lib/vault/blanks";
import type { VaultTool } from "@/lib/vault/open-target";

const TOOL_BUTTONS: readonly { tool: VaultTool; label: string; dot: string }[] = [
  { tool: "chatgpt", label: "ChatGPT에서 열기", dot: "bg-tool-chatgpt" },
  { tool: "claude", label: "Claude에서 열기", dot: "bg-tool-claude" },
  { tool: "gemini", label: "Gemini에서 열기", dot: "bg-tool-gemini" },
];

export interface PreviewPanelProps {
  body: string;
  values: Readonly<Record<string, string>>;
  onCopy: () => void;
  onOpen: (tool: VaultTool) => void;
}

/**
 * 어두운 완성본 미리보기. 채운 값은 굵은 파란 글자, 아직 빈 빈칸은 회색 글자 그대로 보인다.
 * 모든 글자는 텍스트 노드로만 그린다.
 */
export function PreviewPanel({ body, values, onCopy, onOpen }: PreviewPanelProps) {
  const empty = body.trim() === "";
  return (
    <section aria-labelledby="vault-preview-title" className="rounded-card bg-bg-inverse p-5 text-text-inverse md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="vault-preview-title" className="text-caption font-medium text-text-disabled">
          완성본 미리보기
        </h2>
        <Button
          variant="primary"
          disabled={empty}
          onClick={onCopy}
          leadingIcon={<Copy aria-hidden="true" size={16} />}
          className="max-md:hidden"
        >
          완성본 복사
        </Button>
      </div>
      <p
        data-testid="vault-preview"
        className="mt-4 whitespace-pre-wrap break-words text-body-sm leading-[1.7] text-text-inverse"
      >
        {empty
          ? "본문을 쓰면 여기에 완성본이 보여요."
          : segmentBlanks(body, values).map((seg, index) => {
              if (seg.kind === "text") return seg.value;
              if (seg.kind === "filled") {
                return (
                  <strong key={index} className="font-bold text-accent-weak">
                    {seg.value}
                  </strong>
                );
              }
              return (
                <span key={index} className="text-text-disabled">
                  {seg.raw}
                </span>
              );
            })}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        {TOOL_BUTTONS.map(({ tool, label, dot }) => (
          <button
            key={tool}
            type="button"
            disabled={empty}
            onClick={() => onOpen(tool)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-text-inverse/20 bg-text-inverse/10 px-4 text-label font-medium text-text-inverse transition-colors hover:bg-text-inverse/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
            {label}
            <ArrowUpRight aria-hidden="true" size={14} />
          </button>
        ))}
      </div>
    </section>
  );
}
