import { TOOL_LABEL, type PromptTool } from "@/components/content/prompt-links";

export interface LessonKeywordSource {
  courseTitle: string;
  tools: readonly string[];
}

function isPromptTool(value: string): value is PromptTool {
  return value in TOOL_LABEL;
}

/**
 * 강의 Article의 keywords. 학습 목표 문장 대신 코스 이름과 쓰는 도구 이름 같은 짧은 낱말만 쓴다.
 * 도구는 "etc"(기타 도구)처럼 이름이 아닌 값은 뺀다.
 */
export function lessonKeywords({ courseTitle, tools }: LessonKeywordSource): string[] {
  const names = tools.filter(isPromptTool).filter((t) => t !== "etc").map((t) => TOOL_LABEL[t]);
  return [...new Set([courseTitle, ...names])];
}
