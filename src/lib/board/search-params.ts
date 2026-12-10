import { BOARD_BASE_PATH } from "./constants";
import { isBoardCategoryId, isBoardSort, type BoardCategoryId, type BoardSort } from "./categories";

export interface BoardListQuery {
  category: BoardCategoryId | "all";
  sort: BoardSort;
  page: number;
  /** 검색어(제목·본문). 정리된 값만 들어 있고, 검색이 아니면 없다. */
  q?: string;
}

/** 검색어 최대 길이(글자). 넘으면 잘라서 쓴다. DB 함수(0033)도 같은 한도를 둔다. */
export const BOARD_SEARCH_MAX_LENGTH = 50;
/** 공백으로 나눈 낱말 최대 개수. 넘는 낱말은 버린다(DB 함수와 같은 한도). */
export const BOARD_SEARCH_MAX_TERMS = 5;

export const DEFAULT_BOARD_QUERY: BoardListQuery = Object.freeze({
  category: "all",
  sort: "latest",
  page: 1,
});

type RawSearchParams = Record<string, string | string[] | undefined>;

function parseCategory(value: unknown): BoardListQuery["category"] {
  return isBoardCategoryId(value) ? value : DEFAULT_BOARD_QUERY.category;
}

function parseSort(value: unknown): BoardSort {
  return isBoardSort(value) ? value : DEFAULT_BOARD_QUERY.sort;
}

function parsePage(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return DEFAULT_BOARD_QUERY.page;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 1 ? n : DEFAULT_BOARD_QUERY.page;
}

/**
 * 검색어 정리: 앞뒤 공백 제거, 연속 공백·줄바꿈을 한 칸으로, 제어 문자 제거, 낱말 5개·50자까지.
 * 비거나 문자열이 아니면 undefined(검색 아님).
 */
export function normalizeBoardSearchQuery(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const terms = value
    // 주소창으로 들어온 제어 문자는 공백으로 바꾼다.
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, BOARD_SEARCH_MAX_TERMS);
  const joined = Array.from(terms.join(" ")).slice(0, BOARD_SEARCH_MAX_LENGTH).join("").trim();
  return joined || undefined;
}

/** 주소창 쿼리를 목록 조건으로 바꾼다. 잘못된 값·배열·빈 값은 기본값. */
export function parseBoardSearchParams(raw: RawSearchParams): BoardListQuery {
  const q = normalizeBoardSearchQuery(raw.q);
  return {
    category: parseCategory(raw.category),
    sort: parseSort(raw.sort),
    page: parsePage(raw.page),
    ...(q ? { q } : {}),
  };
}

/** 기본값인 항목은 생략한 목록 주소를 만든다. 검색어(q)는 맨 앞에 붙는다. */
export function boardListHref(q: Partial<BoardListQuery>): string {
  const params = new URLSearchParams();
  if (q.q) params.set("q", q.q);
  if (q.category && q.category !== DEFAULT_BOARD_QUERY.category) params.set("category", q.category);
  if (q.sort && q.sort !== DEFAULT_BOARD_QUERY.sort) params.set("sort", q.sort);
  if (q.page && q.page !== DEFAULT_BOARD_QUERY.page) params.set("page", String(q.page));
  const qs = params.toString();
  return qs ? `${BOARD_BASE_PATH}?${qs}` : BOARD_BASE_PATH;
}
