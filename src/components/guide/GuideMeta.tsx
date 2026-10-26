import { BookmarkButton } from "@/components/bookmark/BookmarkButton";
import { LevelTag, ToolTag, type Level, type Tool } from "@/components/ui/Tag";

export const TOOL_LABEL: Record<Tool, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  etc: "기타",
};

export const TOOL_DESCRIPTION: Record<Tool, string> = {
  chatgpt: "OpenAI가 만든 대화형 AI. 처음 시작하기 가장 쉬워요.",
  claude: "Anthropic이 만든 AI. 긴 문서 읽기와 글쓰기에 강해요.",
  gemini: "구글이 만든 AI. 지메일·문서와 바로 이어져요.",
  etc: "그 밖의 AI 서비스. 도구마다 잘하는 일이 달라요.",
};

export const TOOL_ORDER: readonly Tool[] = ["chatgpt", "claude", "gemini", "etc"];

const LEVEL_KEY: Record<string, Level> = {
  초급: "beginner",
  중급: "intermediate",
  고급: "advanced",
};

export function toLevel(label: string): Level {
  return LEVEL_KEY[label] ?? "beginner";
}

/** 2026-10-20 → 2026.10.20 */
export function formatDate(iso: string): string {
  return iso.replaceAll("-", ".");
}

export interface GuideMetaProps {
  tool: Tool;
  level: string;
  lastVerified: string;
  /** 북마크에 쓸 콘텐츠 정보. 없으면 저장 버튼을 그리지 않는다. */
  bookmark?: { id: string; href: string; title: string };
}

export function GuideMeta({ tool, level, lastVerified, bookmark }: GuideMetaProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-text-secondary">
      <ToolTag tool={tool} />
      <LevelTag level={toLevel(level)} />
      <span>
        마지막 확인{" "}
        <time dateTime={lastVerified} className="tabular-nums">
          {formatDate(lastVerified)}
        </time>
      </span>
      {bookmark ? (
        <BookmarkButton type="guide" id={bookmark.id} href={bookmark.href} title={bookmark.title} size="sm" className="sm:ml-auto" />
      ) : null}
    </div>
  );
}
