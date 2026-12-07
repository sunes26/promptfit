import { catalogJson, catalogNotFound } from "./cache-headers";
import type { CatalogCardData } from "./view";

export const SEARCH_KINDS = ["skills", "mcp"] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

export function isSearchKind(kind: string): kind is SearchKind {
  return (SEARCH_KINDS as readonly string[]).includes(kind);
}

/** 슬러그 → 상세 검색 글. 목록 화면이 검색할 때 한 번 받아 간다 */
export function searchTextMap(items: readonly CatalogCardData[]): Record<string, string> {
  return Object.fromEntries(items.map((i) => [i.slug, i.searchText]));
}

/** items가 null이면(알 수 없는 종류) 404 */
export function catalogSearchResponse(items: readonly CatalogCardData[] | null): Response {
  return items ? catalogJson(searchTextMap(items)) : catalogNotFound();
}
