import { Children, isValidElement, type ReactNode } from "react";

export const TAB_TOOLS = ["chatgpt", "claude", "gemini"] as const;
export type TabTool = (typeof TAB_TOOLS)[number];

export const TOOL_LABEL: Readonly<Record<TabTool, string>> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
};

export interface ToolTabSpec {
  tool: TabTool;
  /** 화면을 직접 확인한 날(YYYY-MM-DD) */
  verified: string;
  paid: boolean;
  freeAlt?: string;
  content: ReactNode;
}

/** 원고 작성 실수(필수 prop 누락 등). 빌드의 MDX 렌더에서 바로 드러나도록 던진다. */
export class ToolTabsError extends Error {
  constructor(message: string) {
    super(`<ToolTabs> ${message}`);
    this.name = "ToolTabsError";
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isTabTool(v: unknown): v is TabTool {
  return typeof v === "string" && (TAB_TOOLS as readonly string[]).includes(v);
}

function readSpec(props: Record<string, unknown>): ToolTabSpec {
  const { tool, verified, paid, freeAlt, children } = props;
  if (!isTabTool(tool)) {
    throw new ToolTabsError(`안에는 <ToolTab tool="chatgpt|claude|gemini">만 넣을 수 있어요. (받은 tool: ${String(tool)})`);
  }
  if (typeof verified !== "string" || !DATE_RE.test(verified)) {
    throw new ToolTabsError(`${tool} 탭에 verified="YYYY-MM-DD"(화면을 확인한 날)가 필요해요.`);
  }
  if (paid !== undefined && paid !== "required") {
    throw new ToolTabsError(`${tool} 탭의 paid는 "required"만 쓸 수 있어요.`);
  }
  const isPaid = paid === "required";
  if (isPaid && (typeof freeAlt !== "string" || freeAlt.trim() === "")) {
    throw new ToolTabsError(`${tool} 탭은 유료 필요(paid="required")인데 무료 대체 안내(freeAlt)가 없어요.`);
  }
  return {
    tool,
    verified,
    paid: isPaid,
    ...(isPaid ? { freeAlt: (freeAlt as string).trim() } : {}),
    content: children as ReactNode,
  };
}

/** `<ToolTabs>`의 자식에서 탭 명세를 모은다. 순서는 원고에 쓴 순서 그대로. */
export function collectToolTabs(children: ReactNode): ToolTabSpec[] {
  const specs: ToolTabSpec[] = [];
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" && child.trim() === "") continue;
    if (!isValidElement<Record<string, unknown>>(child)) {
      throw new ToolTabsError("안에는 <ToolTab>만 넣을 수 있어요. 본문은 <ToolTab> 안에 쓰세요.");
    }
    specs.push(readSpec(child.props));
  }
  if (specs.length === 0) throw new ToolTabsError("<ToolTab>이 하나도 없어요.");
  const seen = new Set<TabTool>();
  for (const spec of specs) {
    if (seen.has(spec.tool)) throw new ToolTabsError(`${spec.tool} 탭이 두 번 나와요.`);
    seen.add(spec.tool);
  }
  return specs;
}

/** 보여 줄 탭 고르기: 저장된 도구가 이 탭 목록에 있으면 그것, 아니면 첫 탭. */
export function pickActiveTool(specs: readonly ToolTabSpec[], saved: string | undefined): TabTool {
  const hit = specs.find((s) => s.tool === saved);
  return (hit ?? specs[0]).tool;
}
