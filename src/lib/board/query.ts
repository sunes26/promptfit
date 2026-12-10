import { PAGE_SIZE, POPULAR_WINDOW_DAYS, UNANSWERED_MAX_COMMENTS } from "./constants";
import { BOARD_POSTS } from "./data";
import type { BoardListQuery } from "./search-params";
import type { BoardCategoryId, BoardPost, BoardSort } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;

/** 시드 데이터가 만들어진 날의 기준 시각(KST). 시드 어댑터·시드 쿼리의 기본 'now'로만 쓴다. */
export const SEED_REFERENCE_NOW = "2026-12-09T12:00";

export interface BoardListResult {
  notices: BoardPost[];
  posts: BoardPost[];
  total: number;
  page: number;
  pageCount: number;
  hasMore: boolean;
}

type Comparator = (a: BoardPost, b: BoardPost) => number;

const byLatest: Comparator = (a, b) => b.postedAt.localeCompare(a.postedAt) || b.id - a.id;

const COMPARATORS: Record<BoardSort, Comparator> = {
  latest: byLatest,
  popular: (a, b) => b.likes - a.likes || b.views - a.views || byLatest(a, b),
  comments: (a, b) => b.commentCount - a.commentCount || byLatest(a, b),
};

const NOTICES: readonly BoardPost[] = BOARD_POSTS.filter((p) => p.category === "notice");
const REGULAR_LATEST: readonly BoardPost[] = BOARD_POSTS.filter((p) => p.category !== "notice").sort(
  byLatest,
);

function sortedRegular(sort: BoardSort): BoardPost[] {
  return [...REGULAR_LATEST].sort(COMPARATORS[sort]);
}

/** 제목·본문에 모든 낱말이 들어 있는지(대소문자 무시). DB 함수 board_search_posts와 같은 규칙. */
export function matchesBoardSearch(post: BoardPost, query: string): boolean {
  const haystacks = [post.title.toLowerCase(), post.body.join("\n").toLowerCase()];
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystacks.some((text) => text.includes(term)));
}

/** 검색 결과: 공지도 일반 글과 같이 섞어 정렬한다(위에 고정하지 않는다). */
function searchPosts(q: BoardListQuery & { q: string }): BoardPost[] {
  const query = q.q;
  return [...BOARD_POSTS]
    .sort(COMPARATORS[q.sort])
    .filter((p) => (q.category === "all" || p.category === q.category) && matchesBoardSearch(p, query));
}

export function queryBoardPosts(q: BoardListQuery): BoardListResult {
  const searching = q.q !== undefined;
  const filtered = searching
    ? searchPosts({ ...q, q: q.q as string })
    : sortedRegular(q.sort).filter((p) => q.category === "all" || p.category === q.category);
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(q.page) || 1), pageCount);
  const start = (page - 1) * PAGE_SIZE;
  return {
    notices: !searching && q.category === "all" && page === 1 ? [...NOTICES].sort((a, b) => a.id - b.id) : [],
    posts: filtered.slice(start, start + PAGE_SIZE),
    total,
    page,
    pageCount,
    hasMore: page < pageCount,
  };
}

export function getCategoryCounts(): Record<BoardCategoryId | "all", number> {
  const counts: Record<BoardCategoryId | "all", number> = {
    all: REGULAR_LATEST.length,
    question: 0,
    prompt: 0,
    tips: 0,
    showcase: 0,
    chat: 0,
  };
  for (const post of REGULAR_LATEST) {
    if (post.category !== "notice") counts[post.category] += 1;
  }
  return counts;
}

export function getBoardPost(id: number): BoardPost | undefined {
  return BOARD_POSTS.find((p) => p.id === id);
}

/** 공지 제외 최신순 기준. prev=더 최신 글, next=더 오래된 글. */
export function getAdjacentPosts(id: number): { prev?: BoardPost; next?: BoardPost } {
  const index = REGULAR_LATEST.findIndex((p) => p.id === id);
  if (index < 0) return {};
  const prev = REGULAR_LATEST[index - 1];
  const next = REGULAR_LATEST[index + 1];
  return {
    ...(prev ? { prev } : {}),
    ...(next ? { next } : {}),
  };
}

/**
 * 최근 7일(now 기준) 글을 조회수 내림차순으로. now보다 미래인 글은 제외한다.
 * now 기본값은 시드 데이터 기준 시각이다(시드 날짜가 2026-12라서 실제 오늘 기준이면 비게 된다).
 */
export function getPopularThisWeek(limit = 5, now: string = SEED_REFERENCE_NOW): BoardPost[] {
  const until = Date.parse(now);
  const since = until - POPULAR_WINDOW_DAYS * DAY_MS;
  return REGULAR_LATEST.filter((p) => {
    const at = Date.parse(p.postedAt);
    return at >= since && at <= until;
  })
    .sort((a, b) => b.views - a.views || byLatest(a, b))
    .slice(0, Math.max(0, limit));
}

export function getUnansweredQuestions(limit = 3): BoardPost[] {
  return REGULAR_LATEST.filter(
    (p) => p.category === "question" && p.commentCount <= UNANSWERED_MAX_COMMENTS,
  ).slice(0, Math.max(0, limit));
}
