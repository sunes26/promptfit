import "server-only";
import { getMcpCatalog, getSkillCatalog, type Catalog } from "@/lib/catalog";
import type { CatalogCardData } from "@/lib/catalog/view";
import type { SearchDoc } from "./options";

/** 카탈로그의 플랫폼·AI 이름을 검색 결과의 도구 표시(chatgpt·claude·gemini·etc)로 바꾼다. */
function toolOf(value: string): string {
  if (value.startsWith("claude")) return "claude";
  if (value === "chatgpt" || value === "gemini") return value;
  return "etc";
}

function toolsOf(item: CatalogCardData): string[] {
  const values = [...(item.facets.ai ?? []), ...(item.facets.platform ?? [])];
  return [...new Set(values.map(toolOf))];
}

/**
 * 검색 글은 영문명(스킬만)과 분류만 싣는다. MCP의 subtitle은 연결 방식이라 검색에 쓸모가 적고,
 * 설명은 description 칸에 이미 있다. 상세 검색 글(searchText)까지 넣으면 /search-index.json이 두 배로 커진다
 * (목록 화면은 그 글을 따로 받아 온다).
 */
function textOf(type: "skill" | "mcp", item: CatalogCardData): string {
  return [type === "skill" ? item.subtitle : "", item.category].filter(Boolean).join(" ");
}

/** 검색 결과 줄에 싣는 설명 길이(글자). 설명은 검색 색인에도 들어가서 길수록 /search-index.json이 커진다 */
export const DESCRIPTION_LENGTH = 40;

/** 설명 첫 문장을 낱말 경계에서 잘라 싣는다(전체 설명은 항목 페이지에 있다) */
export function searchDescription(description: string): string {
  const sentence = description.split(/(?<=[.!?])\s+/)[0] ?? description;
  const chars = Array.from(sentence);
  if (chars.length <= DESCRIPTION_LENGTH) return sentence;
  const head = chars.slice(0, DESCRIPTION_LENGTH).join("");
  const cut = head.lastIndexOf(" ");
  return `${(cut > 0 ? head.slice(0, cut) : head).trimEnd()}…`;
}

function docsOf(type: "skill" | "mcp", base: string, catalog: Catalog): SearchDoc[] {
  return catalog.items.map((item) => ({
    id: `${type}:${item.slug}`,
    type,
    title: item.name,
    description: searchDescription(item.description),
    tools: toolsOf(item),
    url: `${base}/${item.slug}`,
    text: textOf(type, item),
    verified: catalog.lastVerified,
  }));
}

/** 스킬·MCP 항목을 검색 문서로 만든다(항목 상세 페이지 주소로 연결). */
export function catalogSearchDocs(): SearchDoc[] {
  return [...docsOf("skill", "/skills", getSkillCatalog()), ...docsOf("mcp", "/mcp", getMcpCatalog())];
}
