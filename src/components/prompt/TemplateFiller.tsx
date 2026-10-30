"use client";

import { useState } from "react";
import type { PromptTool } from "@/components/content/prompt-links";
import { Input } from "@/components/ui/Input";
import { countBlanks, fillSegments, fillTemplate } from "./fillTemplate";
import { PromptCopyButton } from "./PromptCopyButton";
import { ToolOpenLink } from "./ToolOpenLink";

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

  return (
    <div className="flex flex-col gap-5">
      {variables.length > 0 ? (
        <form
          onSubmit={(e) => e.preventDefault()}
          aria-label="빈칸 채우기"
          className="flex flex-col gap-4"
          autoComplete="off"
        >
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

      <section
        aria-label="미리보기"
        className="overflow-hidden rounded-chat border border-border-default bg-bg-card"
      >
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
        <div className="flex flex-wrap items-center gap-2 border-t border-border-default bg-bg-surface px-4 py-3">
          {openTools.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="AI에서 열기">
              {openTools.map((tool) => (
                <ToolOpenLink key={tool} tool={tool} text={filled} />
              ))}
            </div>
          ) : null}
          <PromptCopyButton
            text={filled}
            promptId={promptId}
            tool={primaryTool}
            variant="primary"
            className="ml-auto"
            onCopied={() => setTried(true)}
          />
        </div>
      </section>

      <p role="status" aria-live="polite" className="min-h-5 text-caption text-text-secondary">
        {tried && blanks > 0 ? `빈칸 ${blanks}개가 남아 있어요. 그대로 복사하면 [라벨]이 같이 붙어요.` : ""}
      </p>
    </div>
  );
}
