"use client";

import { useId, type ReactNode } from "react";
import { LessonTabs, type LessonTab } from "@/components/learn/LessonTabs";
import { track } from "@/lib/analytics";
import { prefsStore } from "@/lib/prefs/store";
import { usePrefs } from "@/lib/prefs/hooks";
import {
  TOOL_LABEL,
  collectToolTabs,
  isTabTool,
  pickActiveTool,
  type TabTool,
  type ToolTabSpec,
} from "./tool-tabs-model";

export interface ToolTabProps {
  tool: TabTool;
  /** 화면을 직접 확인한 날, YYYY-MM-DD (필수) */
  verified: string;
  /** 이 도구 탭을 따라 하려면 유료가 필요하면 "required". 그러면 freeAlt가 필수다. */
  paid?: "required";
  /** 유료 필요일 때 무료로 할 수 있는 대체 방법 */
  freeAlt?: string;
  children?: ReactNode;
}

/**
 * `<ToolTabs>` 안에서만 쓰는 표지 컴포넌트. 실제 그리기는 ToolTabs가 props를 읽어 한다.
 * 혼자 렌더되면 본문만 보여 준다.
 */
export function ToolTab({ children }: ToolTabProps) {
  return <>{children}</>;
}

export interface ToolTabsProps {
  children: ReactNode;
  ariaLabel?: string;
}

function PanelHead({ spec }: { spec: ToolTabSpec }) {
  return (
    <div className="mb-4 space-y-3">
      {spec.paid ? (
        <div
          role="note"
          className="rounded-card bg-warning-weak px-5 py-4 text-body-sm font-medium leading-[1.6] text-text-primary"
        >
          <p className="m-0 text-body font-bold text-warning-strong">
            유료 필요 <span className="text-body-sm font-medium">(확인일 {spec.verified}, 무료 대체 있음)</span>
          </p>
          <p className="m-0 mt-1">무료로 하려면: {spec.freeAlt}</p>
        </div>
      ) : null}
      <p className="m-0 text-caption text-text-secondary">
        {TOOL_LABEL[spec.tool]} 화면 확인일 {spec.verified} · 화면 이름은 바뀔 수 있어요. 이름을 찾아 쓰세요.
      </p>
    </div>
  );
}

/**
 * 도구별 화면 설명 탭(ChatGPT/Claude/Gemini). 서버 렌더에서는 첫 탭이 열려 있고,
 * 하이드레이션 뒤 1강에서 고른 도구(prefs.tool)가 있으면 그 탭으로 바뀐다.
 * 탭을 바꾸면 고른 도구가 바뀐다(같은 쪽의 다른 ToolTabs도 함께 바뀐다).
 */
export function ToolTabs({ children, ariaLabel = "도구 선택" }: ToolTabsProps) {
  const specs = collectToolTabs(children);
  const prefs = usePrefs();
  const idPrefix = useId();
  const active = pickActiveTool(specs, prefs.tool);

  const tabs: LessonTab[] = specs.map((s) => ({ id: s.tool, label: TOOL_LABEL[s.tool] }));
  const panels: Record<string, ReactNode> = Object.fromEntries(
    specs.map((s) => [
      s.tool,
      <div key={s.tool}>
        <PanelHead spec={s} />
        {s.content}
      </div>,
    ]),
  );

  return (
    <div className="my-6">
      {prefs.tool === "etc" ? (
        <aside
          aria-label="안내"
          className="mb-4 rounded-card bg-accent-weak px-5 py-4 text-body-sm font-medium leading-[1.6] text-text-primary"
        >
          원리는 같아요. 화면 이름만 달라요. 지금 쓰는 도구는 그대로 쓰시고, 아래에서 가장 비슷한 것을 참고하세요.
        </aside>
      ) : null}
      <LessonTabs
        tabs={tabs}
        activeId={active}
        onChange={(id) => {
          if (!isTabTool(id)) return;
          prefsStore.setTool(id);
          if (id !== prefs.tool) track("tool_select", { tool: id, source: "tabs" });
        }}
        panels={panels}
        ariaLabel={ariaLabel}
        idPrefix={`tooltabs${idPrefix}`}
      />
    </div>
  );
}
