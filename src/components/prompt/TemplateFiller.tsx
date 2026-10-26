"use client";

import { ExternalLink } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { copyText } from "@/components/content/copy-text";
import { buildOpenTarget, TOOL_LABEL, type PromptTool } from "@/components/content/prompt-links";
import { buttonClasses } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { track } from "@/lib/analytics";
import { countBlanks, fillSegments, fillTemplate } from "./fillTemplate";
import { PromptCopyButton } from "./PromptCopyButton";

export interface FillerVariable {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
}

export interface TemplateFillerProps {
  promptId: string;
  template: string;
  variables: readonly FillerVariable[];
  tools: readonly PromptTool[];
}

const OPENABLE: readonly PromptTool[] = ["chatgpt", "claude", "gemini"];

/** 빈칸 입력 + 실시간 미리보기 + 복사/열기. 입력값은 이 컴포넌트 안에만 머문다(주소·분석 전송 없음). */
export function TemplateFiller({ promptId, template, variables, tools }: TemplateFillerProps) {
  const [values, setValues] = useState<Readonly<Record<string, string>>>({});
  const [tried, setTried] = useState(false);

  const filled = fillTemplate(template, values, variables);
  const blanks = countBlanks(template, values);
  const segments = fillSegments(template, values, variables);
  const primaryTool = tools[0] ?? "etc";
  const openTools = OPENABLE.filter((t) => tools.includes(t));

  const onOpen = async (event: MouseEvent<HTMLAnchorElement>, tool: PromptTool): Promise<void> => {
    track("open_in_tool", { tool });
    const target = buildOpenTarget(tool, filled);
    if (!target.copyFirst || !target.url) return;
    event.preventDefault();
    await copyText(filled);
    window.open(target.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-col gap-5">
      {variables.length > 0 ? (
        <form onSubmit={(e) => e.preventDefault()} aria-label="빈칸 채우기" className="flex flex-col gap-4" autoComplete="off">
          {variables.map((v) => (
            <Input
              key={v.key}
              label={v.label}
              required={v.required}
              placeholder={`예: ${v.placeholder}`}
              value={values[v.key] ?? ""}
              onChange={(e) => {
                const next = e.target.value;
                setValues((prev) => ({ ...prev, [v.key]: next }));
              }}
              hint={v.required ? undefined : "선택"}
            />
          ))}
        </form>
      ) : null}

      <section aria-label="미리보기" className="overflow-hidden rounded-chat border border-border-default bg-bg-card">
        <p className="whitespace-pre-wrap px-5 pb-4 pt-5 text-body-sm leading-7 text-text-primary">
          {segments.map((part, i) =>
            part.kind === "filled" ? (
              <mark key={i} className="hl">
                {part.value}
              </mark>
            ) : part.kind === "blank" ? (
              <span key={i} className="text-text-secondary">
                [{part.label}]
              </span>
            ) : (
              <span key={i}>{part.value}</span>
            ),
          )}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-border-default px-3 py-3">
          {openTools.map((tool) => {
            const target = buildOpenTarget(tool, filled);
            return target.url ? (
              <a
                key={tool}
                href={target.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => onOpen(e, tool)}
                className={buttonClasses("ghost", "md", false, "text-accent")}
              >
                <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
                {TOOL_LABEL[tool]}에서 열기
                <span className="sr-only">{target.copyFirst ? "(복사한 뒤 새 창)" : "(새 창)"}</span>
              </a>
            ) : null;
          })}
          <PromptCopyButton text={filled} promptId={promptId} tool={primaryTool} onCopied={() => setTried(true)} />
        </div>
      </section>

      <p role="status" aria-live="polite" className="min-h-5 text-caption text-text-secondary">
        {tried && blanks > 0 ? `빈칸 ${blanks}개가 남아 있어요. 그대로 복사하면 [라벨]이 같이 붙어요.` : ""}
      </p>
    </div>
  );
}
