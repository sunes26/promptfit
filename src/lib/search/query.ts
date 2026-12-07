import MiniSearch, { type SearchResult } from "minisearch";
import { highlightTerms } from "./highlight";
import type { SearchDoc, SearchDocType, SearchHit } from "./options";
import { expandQuery } from "./synonyms";

const TOOL_DISPLAY: Readonly<Record<string, string>> = { chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini" };
const SNIPPET_RADIUS = 48;
const LATIN_TERM = /^[a-z0-9]+$/;

/** 영문 낱말만 오타를 허용한다. 한글 두 글자 조각에 퍼지를 걸면 잡음이 너무 많다. */
function fuzzyFor(term: string): number | false {
  if (!LATIN_TERM.test(term)) return false;
  if (term.length >= 7) return 2;
  if (term.length >= 5) return 1;
  return false;
}

function matchesAny(text: string, terms: readonly string[]): boolean {
  const lower = text.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

/** 설명에 검색어가 있으면 설명, 아니면 본문에서 검색어 주변을 잘라 쓴다. */
export function makeSnippet(description: string, text: string, query: string): string {
  const terms = highlightTerms(query);
  if (terms.length === 0 || matchesAny(description, terms)) return description;
  const lower = text.toLowerCase();
  const at = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0);
  if (at.length === 0) return description;
  const first = Math.min(...at);
  const chars = Array.from(text);
  const start = Math.max(0, first - SNIPPET_RADIUS);
  const end = Math.min(chars.length, first + SNIPPET_RADIUS * 2);
  return `${start > 0 ? "…" : ""}${chars.slice(start, end).join("")}${end < chars.length ? "…" : ""}`;
}

function toHit(r: SearchResult, query: string): SearchHit {
  const description = String(r.description ?? "");
  return {
    id: String(r.id),
    type: r.type as SearchDocType,
    title: String(r.title ?? ""),
    description,
    tools: Array.isArray(r.tools) ? (r.tools as string[]) : [],
    url: String(r.url ?? ""),
    verified: typeof r.verified === "string" ? r.verified : null,
    snippet: makeSnippet(description, String(r.text ?? ""), query),
  };
}

export interface SearchRun {
  /** 동의어를 덧붙인 실제 검색어(강조 표시에도 쓴다) */
  expanded: string;
  hits: SearchHit[];
}

/** 정리 → 동의어 확장 → 검색(영문 오타 허용). */
export function runSearch(index: MiniSearch<SearchDoc>, query: string, limit = 30): SearchRun {
  const expanded = expandQuery(query);
  if (!expanded.trim()) return { expanded, hits: [] };
  const results = index.search(expanded, { fuzzy: fuzzyFor });
  return { expanded, hits: results.slice(0, limit).map((r) => toHit(r, expanded)) };
}

/** 스킬·MCP는 영문 약어 이름이 많아("Git", "GPU") 오타 사전에 넣으면 gpt 같은 검색어에 엉뚱한 추천이 붙는다. */
const VOCABULARY_EXCLUDED: ReadonlySet<string> = new Set(["skill", "mcp"]);

/** 인덱스에 든 강의·가이드·템플릿 문서의 제목·도구(오타 도움말 사전용). */
export function vocabularySources(index: MiniSearch<SearchDoc>): { titles: string[]; tools: string[] } {
  const all = index.search(MiniSearch.wildcard).filter((r) => !VOCABULARY_EXCLUDED.has(String(r.type)));
  const tools = new Set<string>();
  for (const r of all) {
    if (Array.isArray(r.tools)) (r.tools as string[]).forEach((t) => tools.add(TOOL_DISPLAY[t] ?? t));
  }
  return { titles: all.map((r) => String(r.title ?? "")), tools: [...tools] };
}
