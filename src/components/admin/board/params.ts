import { parsePage, pickOne } from "@/lib/admin/schemas";
import type { ContentStatus } from "@/lib/admin/types";
import { BOARD_CATEGORIES } from "@/lib/board/schema";

export const BOARD_TABS = ["post", "comment"] as const;
export type BoardTab = (typeof BOARD_TABS)[number];

export const STATUS_FILTERS = ["all", "visible", "hidden", "deleted"] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number];

export const CATEGORY_FILTERS = ["all", ...BOARD_CATEGORIES.map((c) => c.id), "notice"] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export const MAX_QUERY_LENGTH = 50;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface BoardAdminQuery {
  readonly tab: BoardTab;
  readonly status: StatusFilter;
  readonly category: CategoryFilter;
  readonly q: string;
  readonly reported: boolean;
  readonly page: number;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** URL 쿼리를 안전한 값으로 바꾼다. 알 수 없는 값은 기본값으로 떨어진다. */
export function parseBoardAdminQuery(raw: RawSearchParams): BoardAdminQuery {
  const tab = pickOne(first(raw.tab), BOARD_TABS, "post");
  return {
    tab,
    status: pickOne(first(raw.status), STATUS_FILTERS, "all"),
    category: tab === "post" ? pickOne(first(raw.category), CATEGORY_FILTERS, "all") : "all",
    q: (first(raw.q) ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    reported: first(raw.reported) === "1",
    page: parsePage(first(raw.page)),
  };
}

export function toRpcStatus(status: StatusFilter): ContentStatus | null {
  return status === "all" ? null : status;
}

/** 현재 필터를 주소 쿼리로. 기본값은 빼서 주소를 짧게 둔다. */
export function queryParams(query: BoardAdminQuery): Record<string, string | number | undefined> {
  return {
    tab: query.tab === "post" ? undefined : query.tab,
    status: query.status === "all" ? undefined : query.status,
    category: query.category === "all" ? undefined : query.category,
    q: query.q || undefined,
    reported: query.reported ? "1" : undefined,
    page: query.page > 1 ? query.page : undefined,
  };
}

export function withChange(query: BoardAdminQuery, change: Partial<BoardAdminQuery>): Record<string, string | number | undefined> {
  return queryParams({ ...query, page: 1, ...change });
}
