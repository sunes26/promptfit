import type { Metadata } from "next";
import { readSupabaseEnv } from "@/lib/supabase/env";

/**
 * 전체 공개 글이 이 수보다 적으면 목록을 색인하지 않는다.
 * 글이 몇 개뿐인 목록은 검색 결과에 올려 봐야 얇은 콘텐츠(thin content)로 보이고,
 * 사이트 전체 품질 평가에도 불리하다. 3개 미만이면 사실상 빈 목록이고, 5개를 넘으면
 * 제목·분류·정렬이 갖춰진 목록으로 읽힌다. 그 사이에서 보수적으로 5를 고른다.
 * 글이 쌓이면 코드를 바꾸지 않아도 자동으로 색인 대상이 된다.
 */
export const BOARD_MIN_INDEXABLE_POSTS = 5;

const SEED_ROBOTS: Metadata["robots"] = { index: false, follow: false };
const THIN_ROBOTS: Metadata["robots"] = { index: false, follow: true };

/** Supabase가 연결되지 않아 시드(예시) 글로 그려지는 중인지. */
function isSeedMode(): boolean {
  return readSupabaseEnv() === null;
}

export interface BoardListRobotsInput {
  /** 분류와 상관없는 전체 공개 글 수(공지 제외) */
  totalPosts: number;
  /** 이 분류 필터가 걸린 결과의 전체 글 수 */
  filteredTotal: number;
  /** 요청한 page(정규화 후) */
  page: number;
  /** 이 조건의 전체 페이지 수 */
  pageCount: number;
}

/**
 * 목록의 robots를 한 곳에서 정한다.
 * - 시드 모드: 가짜 글이 색인되지 않게 noindex,nofollow.
 * - 실모드: 전체 글이 적거나, 분류 결과가 비었거나, 범위 밖 page이면 noindex,follow(링크는 따라가게 둔다).
 */
export function boardListRobots(input: BoardListRobotsInput): Metadata["robots"] {
  if (isSeedMode()) return SEED_ROBOTS;
  if (input.totalPosts < BOARD_MIN_INDEXABLE_POSTS) return THIN_ROBOTS;
  if (input.filteredTotal <= 0) return THIN_ROBOTS;
  if (input.page > input.pageCount) return THIN_ROBOTS;
  return undefined;
}

/**
 * 글 상세의 robots. 시드 글은 색인하지 않고, 실데이터에 연결되면 기본값(색인 허용)으로 돌아간다.
 */
export function boardPostRobots(): Metadata["robots"] {
  return isSeedMode() ? SEED_ROBOTS : undefined;
}
