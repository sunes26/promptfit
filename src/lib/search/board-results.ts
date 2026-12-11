/**
 * 통합 검색(/search)의 게시판 결과. 서버(API)와 브라우저가 함께 쓰는 모양과 도우미.
 * 이 파일은 zod 같은 무거운 의존성 없이 둔다(검색 화면 번들에 들어간다).
 */

/** 검색 화면에 보여 주는 게시판 글 수(최신순 상위). */
export const BOARD_PREVIEW_LIMIT = 3;

/** 게시판 결과 API 주소. */
export const BOARD_SEARCH_API_PATH = "/api/search/board";

export interface BoardSearchItem {
  id: number;
  /** 글 주소(/board/<id>) */
  href: string;
  /** 글 종류 이름(예: 질문). 배지가 아니라 회색 보조 글자로 보인다. */
  category: string;
  title: string;
  /** 서식 기호를 뺀 본문 한 토막. 검색어가 있는 곳 앞뒤. */
  snippet: string;
  author: string;
  commentCount: number;
  /** 화면용 날짜(오늘이면 HH:mm, 아니면 MM.DD) */
  date: string;
}

export interface BoardSearchResponse {
  /** 조건에 맞는 공개 글 전체 수 */
  total: number;
  /** 최신순 상위 글(최대 BOARD_PREVIEW_LIMIT개) */
  items: BoardSearchItem[];
}

export type BoardSearchState =
  | { status: "idle" }
  | { status: "loading" }
  /** 설정 없음·조회 실패·요청 한도 초과: 게시판 묶음만 숨긴다 */
  | { status: "unavailable" }
  | ({ status: "ready" } & BoardSearchResponse);

const SNIPPET_BEFORE = 24;
const SNIPPET_AFTER = 90;
const ELLIPSIS = "…";

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** 검색어 낱말 중 text에 가장 먼저 나오는 위치(없으면 -1). 대소문자는 가리지 않는다. */
function firstMatch(text: string, query: string): number {
  const lower = text.toLowerCase();
  let best = -1;
  for (const term of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    const at = lower.indexOf(term);
    if (at >= 0 && (best < 0 || at < best)) best = at;
  }
  return best;
}

/**
 * 결과 카드에 넣을 본문 한 토막. 검색어가 처음 나오는 곳 앞뒤를 자르고, 잘린 쪽에 말줄임을 붙인다.
 * 본문에 검색어가 없으면(제목만 맞음) 앞부분을 쓴다.
 */
export function boardSnippet(text: string, query: string): string {
  const flat = collapse(text);
  if (!flat) return "";
  const at = firstMatch(flat, query);
  const start = at > SNIPPET_BEFORE ? at - SNIPPET_BEFORE : 0;
  const end = Math.min(flat.length, Math.max(at, 0) + SNIPPET_AFTER);
  const body = flat.slice(start, end).trim();
  return `${start > 0 ? `${ELLIPSIS} ` : ""}${body}${end < flat.length ? ` ${ELLIPSIS}` : ""}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** 같은 사이트의 게시판 글 주소만 받는다(다른 사이트로 보내는 링크를 막는다). */
function isBoardHref(value: unknown): value is string {
  return typeof value === "string" && /^\/board\/\d+$/.test(value);
}

function isItem(value: unknown): value is BoardSearchItem {
  if (!isRecord(value)) return false;
  return (
    isCount(value.id) &&
    isBoardHref(value.href) &&
    typeof value.category === "string" &&
    typeof value.title === "string" &&
    typeof value.snippet === "string" &&
    typeof value.author === "string" &&
    isCount(value.commentCount) &&
    typeof value.date === "string"
  );
}

/** API 응답 확인. 모양이 틀리면 null(게시판 묶음을 숨긴다). */
export function parseBoardSearchResponse(value: unknown): BoardSearchResponse | null {
  if (!isRecord(value) || !isCount(value.total) || !Array.isArray(value.items)) return null;
  if (!value.items.every(isItem)) return null;
  return { total: value.total, items: value.items.slice(0, BOARD_PREVIEW_LIMIT) };
}
