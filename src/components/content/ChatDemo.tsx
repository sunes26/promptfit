import type { ReactNode } from "react";
import { ToolMark } from "@/components/ui/ToolLogo";
import { cn } from "@/components/ui/cn";
import type { Tool } from "@/components/ui/Tag";

export type ChatDemoTone = "before" | "after";

export interface ChatDemoProps {
  tone: ChatDemoTone;
  /** 예: "전 · 조건 없이 물었을 때" */
  label: string;
  children: ReactNode;
}

const TOOL: Record<Tool, { name: string; dot: string }> = {
  chatgpt: { name: "ChatGPT", dot: "bg-tool-chatgpt" },
  claude: { name: "Claude", dot: "bg-tool-claude" },
  gemini: { name: "Gemini", dot: "bg-tool-gemini" },
  etc: { name: "AI", dot: "bg-tool-etc" },
};

/** 전/후 비교용 대화 상자. 안의 <Chat>이 말풍선이 된다. */
export function ChatDemo({ tone, label, children }: ChatDemoProps) {
  return (
    <figure data-chat-demo={tone} className="my-6">
      <figcaption
        className={cn(
          "mb-2 text-body-sm font-semibold",
          tone === "before" ? "text-pen-red" : "text-accent",
        )}
      >
        {label}
      </figcaption>
      <div className="flex flex-col gap-5 rounded-chat border border-border-default bg-bg-card p-4 md:p-5">
        {children}
      </div>
    </figure>
  );
}

export interface ChatProps {
  role: "me" | "ai";
  tool?: Tool;
  children: ReactNode;
}

const PROSE =
  "text-body-sm [&_p]:m-0 [&_p+p]:mt-2 [&_ul]:my-2 [&_ol]:my-2 [&_ul]:text-body-sm [&_ol]:text-body-sm [&_li]:text-body-sm [&_table]:text-caption [&_div:has(>table)]:my-3";

export function Chat({ role, tool = "chatgpt", children }: ChatProps) {
  if (role === "me") {
    return (
      <div
        data-chat-role="me"
        className={cn("max-w-[85%] self-end rounded-chat bg-bg-surface px-4 py-3 text-text-primary", PROSE)}
      >
        <span className="sr-only">내 질문: </span>
        {children}
      </div>
    );
  }
  const meta = TOOL[tool];
  return (
    <div data-chat-role="ai" className="min-w-0 self-start">
      <div className="mb-1.5 flex items-center gap-1.5 text-label text-text-secondary">
        <ToolMark tool={tool} dotClass={meta.dot} />
        <span>{meta.name}</span>
        <span className="sr-only"> 답변</span>
      </div>
      <div className={cn("text-text-primary", PROSE)}>{children}</div>
    </div>
  );
}
