import type { Options } from "minisearch";
import { tokenize } from "./tokenize";

export type SearchDocType = "lesson" | "guide" | "prompt" | "skill" | "mcp";

export interface SearchDoc {
  id: string;
  type: SearchDocType;
  title: string;
  description: string;
  tools: string[];
  url: string;
  /** 본문 앞부분(MDX 태그 제거, 600자) */
  text: string;
  /** 마지막 확인 날짜(YYYY-MM-DD) */
  verified?: string;
}

export interface SearchHit {
  id: string;
  type: SearchDocType;
  title: string;
  description: string;
  tools: string[];
  url: string;
  verified: string | null;
  /** 결과에 보여 줄 한두 줄 요약(검색어가 있는 부분을 우선한다) */
  snippet: string;
}

/** 인덱스를 만들 때와 불러올 때가 같은 옵션을 써야 한다. */
export const SEARCH_OPTIONS: Options<SearchDoc> = {
  fields: ["title", "description", "text"],
  storeFields: ["type", "title", "description", "tools", "url", "verified", "text"],
  tokenize,
  searchOptions: {
    boost: { title: 3, description: 1.5 },
    prefix: true,
    combineWith: "OR",
    tokenize,
  },
};

export const TYPE_LABEL: Record<SearchDocType, string> = {
  lesson: "강의",
  guide: "가이드",
  prompt: "템플릿",
  skill: "스킬",
  mcp: "MCP",
};

export const TYPE_ORDER: readonly SearchDocType[] = ["lesson", "guide", "prompt", "skill", "mcp"];
