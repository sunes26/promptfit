"use client";

import { useId, type ReactNode } from "react";
import clsx from "clsx";
import { ToolLogo } from "@/components/ui/ToolLogo";
import { track } from "@/lib/analytics";
import { prefsStore } from "@/lib/prefs/store";
import { usePrefs } from "@/lib/prefs/hooks";
import type { ToolPref } from "@/lib/prefs/types";
import { TAB_TOOLS, TOOL_LABEL, isTabTool, type TabTool } from "./tool-tabs-model";

export interface ToolChooserProps {
  /**
   * 추천 도구 id(chatgpt|claude|gemini). 값은 원고에서 Fact(`tool.recommended`)와 맞춰 넘긴다.
   * 없으면 추천 표시를 하지 않는다.
   */
  recommended?: TabTool;
  /** 추천 이유(두세 줄). 보통 Fact로 관리하는 문구를 넘긴다. 추천이 있을 때만 보인다. */
  children?: ReactNode;
}

const OWN_LABEL = "이미 쓰는 도구가 있어요";

function CardFrame({
  checked,
  children,
}: {
  checked: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={clsx(
        "flex min-h-24 w-full flex-col justify-center gap-2 rounded-card border-2 px-5 py-4 transition-colors",
        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
        checked
          ? "border-accent bg-accent-weak"
          : "border-border-default bg-bg-card hover:border-border-strong",
      )}
    >
      {children}
    </span>
  );
}

function Option({
  name,
  value,
  checked,
  onSelect,
  children,
}: {
  name: string;
  value: ToolPref;
  checked: boolean;
  onSelect: (v: ToolPref) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative block cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="peer sr-only"
      />
      <CardFrame checked={checked}>{children}</CardFrame>
    </label>
  );
}

/**
 * 1강 맨 앞 "처음엔 하나만 고르세요" 화면. 도구 카드 3장 + "이미 쓰는 도구가 있어요".
 * 고른 값은 이 기기(localStorage)에만 저장되고, 이후 모든 `<ToolTabs>`의 기본 탭이 된다.
 * 서버 렌더와 하이드레이션 첫 화면에서는 아무것도 고르지 않은 상태다.
 */
export function ToolChooser({ recommended, children }: ToolChooserProps) {
  if (recommended !== undefined && !isTabTool(recommended)) {
    throw new Error(`<ToolChooser> recommended는 chatgpt|claude|gemini 중 하나여야 해요. (받은 값: ${String(recommended)})`);
  }
  const name = `tool-chooser-${useId()}`;
  const { tool } = usePrefs();

  const select = (value: ToolPref) => {
    prefsStore.setTool(value);
    if (value !== tool) track("tool_select", { tool: value, source: "chooser" });
  };

  return (
    <fieldset className="my-6 min-w-0 border-0 p-0">
      <legend className="mb-3 text-h3 font-bold text-text-primary">처음엔 하나만 고르세요</legend>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,13.5rem),1fr))]">
        {TAB_TOOLS.map((id) => (
          <Option key={id} name={name} value={id} checked={tool === id} onSelect={select}>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ToolLogo tool={id} className="size-7" />
              <span className="whitespace-nowrap text-body font-bold text-text-primary [overflow-wrap:normal]">{TOOL_LABEL[id]}</span>
              {recommended === id ? (
                <span className="ml-auto whitespace-nowrap rounded-full bg-accent-badge px-2.5 py-1 text-label font-bold text-accent-strong">
                  추천
                </span>
              ) : null}
            </span>
          </Option>
        ))}
      </div>
      <div className="mt-3">
        <Option name={name} value="etc" checked={tool === "etc"} onSelect={select}>
          <span className="text-body font-bold text-text-primary">{OWN_LABEL}</span>
          <span className="text-body-sm text-text-secondary">
            그대로 쓰세요. 원리는 같고 화면 이름만 달라요.
          </span>
        </Option>
      </div>
      {recommended !== undefined && children ? (
        <div className="mt-4 text-body-sm leading-[1.6] text-text-secondary [&>p]:m-0 [&>p+p]:mt-2">
          {children}
        </div>
      ) : null}
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-body-sm font-medium text-accent-strong">
        {tool !== undefined
          ? `${tool === "etc" ? "지금 쓰는 도구를 그대로 쓰기로 했어요" : `${TOOL_LABEL[tool]}로 정했어요`}. 이 기기에만 저장돼요. 바꾸려면 다른 카드를 누르세요.`
          : ""}
      </p>
    </fieldset>
  );
}
