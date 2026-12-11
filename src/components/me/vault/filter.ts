import { SOURCE_TYPES, type VaultItem, type VaultSourceType } from "@/lib/vault/types";

export type SortKey = "updated" | "created" | "title";
export type SourceFilter = "all" | VaultSourceType;

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "updated", label: "최근 수정순" },
  { value: "created", label: "저장한 순" },
  { value: "title", label: "이름순" },
];

export interface VaultFilter {
  query: string;
  source: SourceFilter;
  sort: SortKey;
}

export function sourceCounts(items: readonly VaultItem[]): Record<SourceFilter, number> {
  const counts: Record<SourceFilter, number> = { all: items.length, template: 0, lesson: 0, board: 0, custom: 0 };
  for (const item of items) counts[item.sourceType] += 1;
  return counts;
}

export function isSourceFilter(value: string): value is SourceFilter {
  return value === "all" || (SOURCE_TYPES as readonly string[]).includes(value);
}

const byTimeDesc = (key: "updatedAt" | "createdAt") => (a: VaultItem, b: VaultItem): number =>
  Date.parse(b[key]) - Date.parse(a[key]);

const COMPARE: Record<SortKey, (a: VaultItem, b: VaultItem) => number> = {
  updated: byTimeDesc("updatedAt"),
  created: byTimeDesc("createdAt"),
  title: (a, b) => a.title.localeCompare(b.title, "ko"),
};

/** 출처·검색어로 거르고 정렬한 새 배열. 검색은 제목과 본문에서 대소문자 없이 찾는다. */
export function filterVault(items: readonly VaultItem[], { query, source, sort }: VaultFilter): VaultItem[] {
  const needle = query.trim().toLowerCase();
  return items
    .filter((item) => source === "all" || item.sourceType === source)
    .filter((item) => needle === "" || `${item.title}\n${item.body}`.toLowerCase().includes(needle))
    .sort(COMPARE[sort]);
}
