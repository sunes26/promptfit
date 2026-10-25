"use client";

import { ArrowUp, ExternalLink } from "lucide-react";
import type { MouseEvent } from "react";
import { track } from "@/lib/analytics";
import { CopyButton } from "./CopyButton";
import { copyText } from "./copy-text";
import { buildOpenTarget, TOOL_DOT, TOOL_LABEL, type PromptTool } from "./prompt-links";

export interface PromptActionsProps {
  text: string;
  tool: PromptTool;
  openUrl?: string;
}

export function PromptActions({ text, tool, openUrl }: PromptActionsProps) {
  const target = buildOpenTarget(tool, text, openUrl);

  const onOpen = async (event: MouseEvent<HTMLAnchorElement>) => {
    track("open_in_tool", { tool });
    if (!target.copyFirst || !target.url) return;
    event.preventDefault();
    await copyText(text);
    window.open(target.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-border-default px-4 py-4 sm:border-t-0 sm:px-5 sm:pt-0">
      <span className="inline-flex min-h-9 items-center gap-2 rounded-control border border-border-default px-3 text-body-sm text-text-primary">
        <span className={`size-2 rounded-full ${TOOL_DOT[tool]}`} aria-hidden="true" />
        {TOOL_LABEL[tool]}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-2">
        {target.url ? (
          <a
            href={target.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onOpen}
            className="inline-flex min-h-11 items-center gap-2 px-2 text-body-sm font-medium text-accent hover:text-accent-strong"
          >
            <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
            {target.label}
            <span className="sr-only">(새 창)</span>
          </a>
        ) : null}
        <CopyButton text={text} tool={tool} />
        <span
          className="inline-flex size-11 items-center justify-center rounded-full bg-bg-inverse text-text-inverse"
          aria-hidden="true"
        >
          <ArrowUp size={20} strokeWidth={1.75} />
        </span>
      </div>
    </div>
  );
}
