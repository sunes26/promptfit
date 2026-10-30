export type PromptTool = "chatgpt" | "claude" | "gemini" | "etc";

export const TOOL_LABEL: Record<PromptTool, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  etc: "기타 도구",
};

export const TOOL_DOT: Record<PromptTool, string> = {
  chatgpt: "bg-tool-chatgpt",
  claude: "bg-tool-claude",
  gemini: "bg-tool-gemini",
  etc: "bg-tool-etc",
};

export const MAX_URL_LENGTH = 2000;

export interface OpenTarget {
  url: string | null;
  /** true면 먼저 복사한 뒤 새 창을 연다 */
  copyFirst: boolean;
  label: string;
}

/** 도구별 "열기" 링크. 미리 채울 수 없거나 URL이 너무 길면 "복사 후 열기". */
export function buildOpenTarget(tool: PromptTool, text: string, openUrl?: string): OpenTarget {
  const name = TOOL_LABEL[tool];
  const open = { copyFirst: false, label: `${name}에서 열기` };
  const afterCopy = { copyFirst: true, label: "복사 후 열기" };

  if (openUrl) return { url: openUrl, ...open };
  if (tool === "gemini") return { url: "https://gemini.google.com/app", ...afterCopy };
  if (tool === "etc") return { url: null, ...open };

  // ChatGPT: ?q=는 바로 전송되고 ?prompt=는 입력칸에 채우기만 한다
  const base = tool === "chatgpt" ? "https://chatgpt.com/?prompt=" : "https://claude.ai/new?q=";
  const url = base + encodeURIComponent(text);
  if (url.length > MAX_URL_LENGTH) {
    return { url: base.split("?")[0], ...afterCopy };
  }
  return { url, ...open };
}
