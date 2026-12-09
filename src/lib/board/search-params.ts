import { BOARD_BASE_PATH } from "./constants";
import {
  boardCategoryIdSchema,
  boardSortSchema,
  type BoardCategoryId,
  type BoardSort,
} from "./schema";

export interface BoardListQuery {
  category: BoardCategoryId | "all";
  sort: BoardSort;
  page: number;
}

export const DEFAULT_BOARD_QUERY: BoardListQuery = Object.freeze({
  category: "all",
  sort: "latest",
  page: 1,
});

type RawSearchParams = Record<string, string | string[] | undefined>;

function parseCategory(value: unknown): BoardListQuery["category"] {
  const parsed = boardCategoryIdSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_BOARD_QUERY.category;
}

function parseSort(value: unknown): BoardSort {
  const parsed = boardSortSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_BOARD_QUERY.sort;
}

function parsePage(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return DEFAULT_BOARD_QUERY.page;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 ? n : DEFAULT_BOARD_QUERY.page;
}

/** 주소창 쿼리를 목록 조건으로 바꾼다. 잘못된 값·배열·빈 값은 기본값. */
export function parseBoardSearchParams(raw: RawSearchParams): BoardListQuery {
  return {
    category: parseCategory(raw.category),
    sort: parseSort(raw.sort),
    page: parsePage(raw.page),
  };
}

/** 기본값인 항목은 생략한 목록 주소를 만든다. */
export function boardListHref(q: Partial<BoardListQuery>): string {
  const params = new URLSearchParams();
  if (q.category && q.category !== DEFAULT_BOARD_QUERY.category) params.set("category", q.category);
  if (q.sort && q.sort !== DEFAULT_BOARD_QUERY.sort) params.set("sort", q.sort);
  if (q.page && q.page !== DEFAULT_BOARD_QUERY.page) params.set("page", String(q.page));
  const qs = params.toString();
  return qs ? `${BOARD_BASE_PATH}?${qs}` : BOARD_BASE_PATH;
}
