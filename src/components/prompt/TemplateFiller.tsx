"use client";

import { useState, type ReactNode } from "react";
import type { PromptTool } from "@/components/content/prompt-links";
import { NoAdsZone } from "@/components/ui/AdSlot";
import { cn } from "@/components/ui/cn";
import { Input } from "@/components/ui/Input";
import { countBlanks, fillSegments, fillTemplate } from "./fillTemplate";
import { MobileCopyBar } from "./MobileCopyBar";
import { PromptPreviewPanel } from "./PromptPreviewPanel";
import { ToolOpenLink } from "./ToolOpenLink";

export interface FillerVariable {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
}

/** 빈칸 입력값(변수 key 기준). 동작 줄에 값을 넘길 때 쓴다. */
export type FillerValues = Readonly<Record<string, string>>;
/** 값 없이 그대로 쓰거나, 지금 입력값을 받아 그리는 함수 */
export type FillerSlot = ReactNode | ((values: FillerValues) => ReactNode);

export interface TemplateFillerProps {
  promptId: string;
  template: string;
  variables: readonly FillerVariable[];
  tools: readonly PromptTool[];
  /** stack: 위아래로 쌓기(서랍), split: 넓은 화면에서 왼쪽 입력·오른쪽 미리보기(상세 페이지) */
  layout?: "stack" | "split";
  /** split일 때 왼쪽 입력칸 위에 놓을 머리말(분류·제목·설명) */
  intro?: ReactNode;
  /** 미리보기 아래 동작 줄 맨 앞(예: 저장 버튼) */
  actions?: FillerSlot;
  /** 주면 모바일 아래 복사 막대를 보여 주고, 막대 왼쪽에 이 요소를 놓는다 */
  copyBarStart?: FillerSlot;
  /** 빈칸 채우기 뒤에 이어지는 내용(모바일 복사 막대는 이 내용이 끝날 때까지 따라온다) */
  children?: ReactNode;
}

const OPENABLE: readonly PromptTool[] = ["chatgpt", "claude", "gemini"];

interface FieldsProps {
  variables: readonly FillerVariable[];
  values: Readonly<Record<string, string>>;
  onChange: (key: string, value: string) => void;
  boxed: boolean;
}

function FillerFields({ variables, values, onChange, boxed }: FieldsProps) {
  if (variables.length === 0) return null;
  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="빈칸 채우기"
      autoComplete="off"
      className={cn(
        "flex flex-col gap-4",
        boxed &&
          "rounded-panel border border-border-default bg-bg-card p-[18px] shadow-card md:gap-[18px] md:px-7 md:py-[26px]",
      )}
    >
      {variables.map((v) => (
        <Input
          key={v.key}
          label={v.label}
          required={v.required}
          placeholder={`예: ${v.placeholder}`}
          value={values[v.key] ?? ""}
          onChange={(e) => onChange(v.key, e.target.value)}
          hint={v.required ? undefined : "선택"}
        />
      ))}
    </form>
  );
}

interface FillerOutputProps {
  segments: ReturnType<typeof fillSegments>;
  filled: string;
  promptId: string;
  tool: PromptTool;
  blanks: number;
  tried: boolean;
  openTools: readonly PromptTool[];
  actions?: ReactNode;
  hideCopyOnMobile: boolean;
  onCopied: () => void;
}

/** 미리보기 + 남은 빈칸 안내 + 동작 줄(저장·AI에서 열기) */
function FillerOutput({
  segments,
  filled,
  promptId,
  tool,
  blanks,
  tried,
  openTools,
  actions,
  hideCopyOnMobile,
  onCopied,
}: FillerOutputProps) {
  return (
    <>
      <PromptPreviewPanel
        segments={segments}
        filled={filled}
        promptId={promptId}
        tool={tool}
        onCopied={onCopied}
        hideCopyOnMobile={hideCopyOnMobile}
      />
      <p role="status" aria-live="polite" className="min-h-5 text-caption text-text-secondary">
        {tried && blanks > 0 ? `빈칸 ${blanks}개가 남아 있어요. 그대로 복사하면 [라벨]이 같이 붙어요.` : ""}
      </p>
      {actions || openTools.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2.5">
          {actions}
          {openTools.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="AI에서 열기">
              {openTools.map((t) => (
                <ToolOpenLink key={t} tool={t} text={filled} size="button" />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

interface FillerLayoutProps {
  split: boolean;
  intro?: ReactNode;
  fields: ReactNode;
  output: ReactNode;
}

/** split: 넓은 화면에서 왼쪽 입력·오른쪽 미리보기(따라옴), stack: 위아래로 쌓기 */
function FillerLayout({ split, intro, fields, output }: FillerLayoutProps) {
  if (!split) {
    return (
      <div className="flex flex-col gap-5">
        {fields}
        {output}
      </div>
    );
  }
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:items-start lg:gap-10">
      <div className="flex flex-col gap-5">
        {intro}
        {fields}
      </div>
      <div className="mt-6 flex flex-col gap-[18px] lg:sticky lg:top-24 lg:mt-0">{output}</div>
    </div>
  );
}

const resolveSlot = (slot: FillerSlot, values: FillerValues): ReactNode =>
  typeof slot === "function" ? slot(values) : slot;

/** 빈칸 입력 + 실시간 미리보기 + 복사/열기. 입력값은 이 컴포넌트 안에만 머문다(주소·분석 전송 없음). */
export function TemplateFiller({
  promptId,
  template,
  variables,
  tools,
  layout = "stack",
  intro,
  actions,
  copyBarStart,
  children,
}: TemplateFillerProps) {
  const [values, setValues] = useState<Readonly<Record<string, string>>>({});
  const [tried, setTried] = useState(false);

  const filled = fillTemplate(template, values, variables);
  const primaryTool = tools[0] ?? "etc";
  const split = layout === "split";
  const hasBar = copyBarStart !== undefined;
  const actionsNode = actions === undefined ? undefined : resolveSlot(actions, values);
  const barStartNode = copyBarStart === undefined ? undefined : resolveSlot(copyBarStart, values);
  const onCopied = (): void => setTried(true);
  const onChange = (key: string, value: string): void => setValues((prev) => ({ ...prev, [key]: value }));

  const output = (
    <FillerOutput
      segments={fillSegments(template, values, variables)}
      filled={filled}
      promptId={promptId}
      tool={primaryTool}
      blanks={countBlanks(template, values)}
      tried={tried}
      openTools={OPENABLE.filter((t) => tools.includes(t))}
      actions={actionsNode}
      hideCopyOnMobile={hasBar}
      onCopied={onCopied}
    />
  );

  return (
    <div>
      <NoAdsZone>
        <FillerLayout
          split={split}
          intro={intro}
          fields={<FillerFields variables={variables} values={values} onChange={onChange} boxed={split} />}
          output={output}
        />
      </NoAdsZone>
      {children}
      {hasBar ? (
        <MobileCopyBar text={filled} promptId={promptId} tool={primaryTool} onCopied={onCopied} start={barStartNode} />
      ) : null}
    </div>
  );
}
