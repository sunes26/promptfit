import { cn } from "./cn";
import { ToolMark } from "@/components/ui/ToolLogo";

export type Tool = "chatgpt" | "claude" | "gemini" | "etc";
export type Level = "beginner" | "intermediate" | "advanced" | "expert";

const TOOL_META: Record<Tool, { label: string; dot: string }> = {
  chatgpt: { label: "ChatGPT", dot: "bg-tool-chatgpt" },
  claude: { label: "Claude", dot: "bg-tool-claude" },
  gemini: { label: "Gemini", dot: "bg-tool-gemini" },
  etc: { label: "기타", dot: "bg-tool-etc" },
};

const LEVEL_LABEL: Record<Level, string> = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
  expert: "전문가",
};

const BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border-default bg-bg-card px-2.5 py-1 text-label font-medium leading-none text-text-secondary";

interface ToolTagProps {
  tool: Tool;
  className?: string;
}

export function ToolTag({ tool, className }: ToolTagProps) {
  const meta = TOOL_META[tool];
  return (
    <span className={cn(BASE, className)}>
      <ToolMark tool={tool} dotClass={meta.dot} />
      {meta.label}
    </span>
  );
}

interface LevelTagProps {
  level: Level;
  className?: string;
}

export function LevelTag({ level, className }: LevelTagProps) {
  return <span className={cn(BASE, className)}>{LEVEL_LABEL[level]}</span>;
}
